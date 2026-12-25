package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.dto.ai.CatalogRequest;
import com.kalasetu.api.dto.ai.CatalogResult;
import com.kalasetu.api.dto.ai.TranscribeResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.content.Media;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;

import java.util.Base64;
import java.util.Map;

/**
 * Spring AI (Google GenAI / Gemini) implementation of AiTextService.
 * Uses prompt templates, 1 retry on malformed JSON, and graceful deterministic fallback.
 */
@Slf4j
@Service
public class GeminiAiTextService implements AiTextService {

    private final AiProperties aiProperties;
    private final PromptLoader promptLoader;
    private final CatalogPostProcessor postProcessor;
    private final CatalogFallbackGenerator fallbackGenerator;
    private final ObjectMapper objectMapper;
    private final ChatClient chatClient;

    public GeminiAiTextService(
            AiProperties aiProperties,
            PromptLoader promptLoader,
            CatalogPostProcessor postProcessor,
            CatalogFallbackGenerator fallbackGenerator,
            ObjectMapper objectMapper,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider
    ) {
        this.aiProperties = aiProperties;
        this.promptLoader = promptLoader;
        this.postProcessor = postProcessor;
        this.fallbackGenerator = fallbackGenerator;
        this.objectMapper = objectMapper;
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        this.chatClient = builder != null ? builder.build() : null;
    }

    @Override
    public TranscribeResult transcribe(byte[] audioBytes, String mimeType, String sourceLanguage) {
        String lang = normalizeLang(sourceLanguage);
        if (!aiProperties.isConfigured() || chatClient == null) {
            return new TranscribeResult(
                    "",
                    lang,
                    null,
                    "fallback_simulated",
                    "AI transcription is unavailable right now. Please use browser voice typing or type your product description."
            );
        }

        String prompt = promptLoader.load("transcribe_audio.txt", Map.of("sourceLanguage", lang));
        long callStart = System.currentTimeMillis();
        log.info(">>> [GEMINI CALL] feature=transcribe model={} mimeType={} audioBytes={} lang={}",
                aiProperties.getTextModel(), mimeType, audioBytes.length, lang);
        try {
            String raw = chatClient.prompt()
                    .user(u -> u
                            .text(prompt)
                            .media(new Media(MimeTypeUtils.parseMimeType(mimeType), new ByteArrayResource(audioBytes))))
                    .call()
                    .content();

            log.info("<<< [GEMINI RESPONSE] feature=transcribe model={} durationMs={} response={}",
                    aiProperties.getTextModel(), System.currentTimeMillis() - callStart, preview(raw));
            JsonNode node = parseJson(raw);
            String transcript = node.path("transcript").asText("").trim();
            String detected = normalizeLang(node.path("detectedLanguage").asText(lang));
            Double confidence = node.has("confidence") && node.path("confidence").isNumber()
                    ? node.path("confidence").asDouble() : null;

            aiProperties.setLastCallStatus("200_ok");
            return new TranscribeResult(transcript, detected, confidence, "gemini", null);
        } catch (Exception ex) {
            aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
            log.warn("Gemini transcription failed, returning fallback: {}", ex.getClass().getSimpleName());
            return new TranscribeResult(
                    "",
                    lang,
                    null,
                    "fallback_simulated",
                    "AI transcription failed or timed out. Please use browser voice typing or type your description."
            );
        }
    }

    @Override
    public CatalogResult generateCatalog(CatalogRequest request) {
        String lang = normalizeLang(request.sourceLanguage());
        String sourceTextForCheck = (request.transcript() == null ? "" : request.transcript())
                + " " + (request.extraNotes() == null ? "" : request.extraNotes());

        if (!aiProperties.isConfigured() || chatClient == null) {
            return fallbackGenerator.generate(request);
        }

        String prompt = promptLoader.load("catalog_generate.txt", Map.of(
                "category", request.category() == null ? "handicraft" : request.category().trim(),
                "sourceLanguage", lang,
                "transcript", request.transcript() == null ? "" : request.transcript().trim(),
                "extraNotes", request.extraNotes() == null ? "" : request.extraNotes().trim()
        ));

        byte[] imageBytes = decodeOptionalBase64Image(request.imageBase64());
        String imageMime = detectSimpleImageMime(imageBytes);

        int maxAttempts = 1 + Math.max(0, Math.min(1, aiProperties.getMaxRetries()));
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                final String finalPrompt = attempt == 1
                        ? prompt
                        : prompt + "\n\nIMPORTANT: Your previous response was not valid JSON. Return ONLY valid raw JSON matching the exact schema.";

                long callStart = System.currentTimeMillis();
                log.info(">>> [GEMINI CALL] feature=catalog model={} attempt={}/{} category={} lang={} hasImage={}",
                        aiProperties.getTextModel(), attempt, maxAttempts, request.category(), lang, imageBytes != null);

                String raw = chatClient.prompt()
                        .user(u -> {
                            u.text(finalPrompt);
                            if (imageBytes != null && imageMime != null) {
                                u.media(new Media(MimeTypeUtils.parseMimeType(imageMime), new ByteArrayResource(imageBytes)));
                            }
                        })
                        .call()
                        .content();

                log.info("<<< [GEMINI RESPONSE] feature=catalog model={} attempt={}/{} durationMs={} response={}",
                        aiProperties.getTextModel(), attempt, maxAttempts, System.currentTimeMillis() - callStart, preview(raw));
                CatalogResult parsed = postProcessor.parseAndValidate(raw, sourceTextForCheck, "gemini");
                aiProperties.setLastCallStatus("200_ok");
                return parsed;
            } catch (IllegalArgumentException parseEx) {
                aiProperties.setLastCallStatus("parse_error");
                log.warn("Gemini catalog JSON validation failed on attempt {}/{}", attempt, maxAttempts);
            } catch (Exception ex) {
                aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
                log.warn("Gemini catalog call failed on attempt {}/{}: {}", attempt, maxAttempts, ex.getClass().getSimpleName());
                break;
            }
        }
        return fallbackGenerator.generate(request);
    }

    private JsonNode parseJson(String raw) throws Exception {
        String s = raw == null ? "" : raw.trim();
        if (s.startsWith("```")) {
            int nl = s.indexOf('\n');
            if (nl > 0) s = s.substring(nl + 1);
            if (s.endsWith("```")) s = s.substring(0, s.length() - 3);
        }
        return objectMapper.readTree(s.trim());
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "en";
        String l = lang.trim().toLowerCase();
        return ("hi".equals(l) || "gu".equals(l) || "en".equals(l)) ? l : "en";
    }

    private byte[] decodeOptionalBase64Image(String dataUrlOrBase64) {
        if (dataUrlOrBase64 == null || dataUrlOrBase64.isBlank()) return null;
        try {
            String base64 = dataUrlOrBase64.trim();
            int comma = base64.indexOf(',');
            if (base64.startsWith("data:") && comma > 0) {
                base64 = base64.substring(comma + 1);
            }
            byte[] decoded = Base64.getDecoder().decode(base64);
            return decoded.length <= FileValidationService.MAX_IMAGE_BYTES ? decoded : null;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private String detectSimpleImageMime(byte[] b) {
        if (b == null || b.length < 12) return null;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E') return "image/webp";
        return null;
    }

    private String preview(String raw) {
        if (raw == null) return "null";
        String clean = raw.replaceAll("\\s+", " ").trim();
        return clean.length() > 350 ? clean.substring(0, 350) + "..." : clean;
    }
}
