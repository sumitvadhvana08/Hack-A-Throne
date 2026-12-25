package com.kalasetu.api.controller;

import com.kalasetu.api.config.AiProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Reports whether Gemini AI is configured, which model IDs are active, and lastCallStatus.
 * Optional ?probe=true performs one tiny live call to verify the key works.
 * Restricted to SELLER and ADMIN; never exposes the API key.
 */
@Slf4j
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiHealthController {

    private final AiProperties aiProperties;
    private final RestClient restClient = RestClient.builder().build();

    @GetMapping("/health")
    @PreAuthorize("hasAnyRole('SELLER', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> health(
            @RequestParam(defaultValue = "false") boolean probe
    ) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("configured", aiProperties.isConfigured());
        resp.put("keyConfigured", aiProperties.isConfigured());
        resp.put("textModel", aiProperties.getTextModel());
        resp.put("visionModel", aiProperties.getVisionModel());
        resp.put("imageModel", aiProperties.getImageModel());

        if (probe) {
            if (!aiProperties.isConfigured()) {
                aiProperties.setLastCallStatus("key_missing");
                resp.put("probeOk", false);
                resp.put("probeMessage", "GEMINI_API_KEY is not configured.");
            } else {
                long start = System.currentTimeMillis();
                try {
                    String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                            + aiProperties.getTextModel() + ":generateContent?key=" + aiProperties.getApiKey().trim();
                    Map<String, Object> body = Map.of(
                            "contents", List.of(Map.of("parts", List.of(Map.of("text", "Reply with exactly: OK"))))
                    );
                    log.info(">>> [GEMINI CALL] feature=health_probe model={}", aiProperties.getTextModel());
                    String reply = restClient.post()
                            .uri(url)
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(body)
                            .retrieve()
                            .body(String.class);
                    long ms = System.currentTimeMillis() - start;
                    log.info("<<< [GEMINI RESPONSE] feature=health_probe model={} status=200 durationMs={} responseLen={}",
                            aiProperties.getTextModel(), ms, reply == null ? 0 : reply.length());
                    aiProperties.setLastCallStatus("200_ok");
                    resp.put("probeOk", true);
                    resp.put("probeLatencyMs", ms);
                } catch (RestClientResponseException ex) {
                    int status = ex.getStatusCode().value();
                    long ms = System.currentTimeMillis() - start;
                    log.warn("<<< [GEMINI RESPONSE] feature=health_probe model={} status={} durationMs={}",
                            aiProperties.getTextModel(), status, ms);
                    aiProperties.setLastCallStatus("http_" + status);
                    resp.put("probeOk", false);
                    resp.put("probeMessage", "Gemini probe returned HTTP " + status);
                } catch (Exception ex) {
                    long ms = System.currentTimeMillis() - start;
                    log.warn("<<< [GEMINI RESPONSE] feature=health_probe model={} error={} durationMs={}",
                            aiProperties.getTextModel(), ex.getClass().getSimpleName(), ms);
                    resp.put("probeOk", false);
                    resp.put("probeMessage", "Gemini probe failed: " + ex.getClass().getSimpleName());
                }
            }
        }

        resp.put("lastCallStatus", aiProperties.getLastCallStatus());
        return ResponseEntity.ok(resp);
    }
}
