package com.kalasetu.api.controller;

import com.kalasetu.api.entity.AIJob;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.repository.AIJobRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.service.PricingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AI utility endpoints wired to the MySQL AIJob audit log and deterministic PricingService.
 * External Gemini API calls can be plugged in behind these endpoints using GEMINI_API_KEY.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AiController {

    private final AIJobRepository aiJobRepository;
    private final PricingService pricingService;
    private final ProductRepository productRepository;

    @GetMapping("/jobs/{id}")
    public ResponseEntity<Map<String, Object>> getJob(@PathVariable String id) {
        AIJob job = aiJobRepository.findById(id).orElse(null);
        if (job == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(Map.of("job", job));
    }

    @PostMapping("/ai/pricing")
    public ResponseEntity<Map<String, Object>> pricing(@RequestBody Map<String, Object> body) {
        String jobId = completeJob("pricing");
        return ResponseEntity.ok(Map.of("jobId", jobId, "pricing", pricingService.calculateFairPrice(body)));
    }

    @PostMapping("/ai/buyer-search")
    public ResponseEntity<Map<String, Object>> buyerSearch(@RequestBody Map<String, String> body) {
        String jobId = completeJob("search");
        String q = body.getOrDefault("query", "").trim().toLowerCase();
        List<String> matched = productRepository.findByPublishedTrueOrderByCreatedAtDesc().stream()
                .filter(p -> q.isEmpty()
                        || p.getTitleEn().toLowerCase().contains(q)
                        || p.getCluster().toLowerCase().contains(q)
                        || p.getCategory().name().contains(q))
                .map(p -> String.valueOf(p.getId()))
                .toList();

        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "result", Map.of(
                        "query", q,
                        "interpretedIntent", "Matching handmade crafts for: " + (q.isEmpty() ? "all" : q),
                        "suggestedCategory", "all",
                        "matchedProductIds", matched,
                        "aiUsed", false
                )
        ));
    }

    @PostMapping("/ai/analyze-image")
    public ResponseEntity<Map<String, Object>> analyzeImage(@RequestBody Map<String, Object> body) {
        String jobId = completeJob("image_analysis");
        String category = String.valueOf(body.getOrDefault("categoryHint", "pottery"));
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "analysis", Map.of(
                        "qualityScoreLabel", "good",
                        "detectedCraft", category,
                        "lightingFeedback", "Lighting looks balanced for catalog listing.",
                        "framingFeedback", "Product is well-centered.",
                        "backgroundFeedback", "Clean studio backdrop recommended.",
                        "recommendedBackdrop", "white",
                        "spokenTip", "Hold the camera steady and keep bright daylight behind you.",
                        "materialNotes", "Configure GEMINI_API_KEY in Spring Boot for live multimodal analysis."
                )
        ));
    }

    @PostMapping("/ai/transcribe")
    public ResponseEntity<Map<String, Object>> transcribe(@RequestBody Map<String, Object> body) {
        String jobId = completeJob("transcribe");
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "transcript", "",
                "detectedLanguage", body.getOrDefault("languageHint", "hi")
        ));
    }

    @PostMapping("/ai/catalog")
    public ResponseEntity<Map<String, Object>> catalog(@RequestBody Map<String, Object> body) {
        String jobId = completeJob("catalog");
        String transcript = String.valueOf(body.getOrDefault("transcript", "Handcrafted Indian Artisan Item"));
        String shortTitle = transcript.length() > 60 ? transcript.substring(0, 60) : transcript;
        Map<String, Object> catalog = new java.util.LinkedHashMap<>();
        catalog.put("detectedLanguage", body.getOrDefault("sourceLanguage", "en"));
        catalog.put("titleEn", shortTitle);
        catalog.put("titleHi", shortTitle);
        catalog.put("descriptionEn", transcript);
        catalog.put("descriptionHi", transcript);
        catalog.put("bulletsEn", List.of("Handmade by verified Indian artisan", "Authentic cluster craft"));
        catalog.put("bulletsHi", List.of("सत्यापित भारतीय कारीगर द्वारा हस्तनिर्मित"));
        catalog.put("tags", List.of("handmade", "indian-craft"));
        catalog.put("category", "textile");
        catalog.put("materials", List.of("Natural fiber"));
        catalog.put("hsnCode", "5007");
        catalog.put("gemCategory", "Handicrafts & Artisanal Goods");
        catalog.put("artisanConfirmText", "Please review the generated catalog details before publishing.");
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "catalog", catalog
        ));
    }

    @PostMapping("/ai/translate")
    public ResponseEntity<Map<String, Object>> translate(@RequestBody Map<String, String> body) {
        String jobId = completeJob("translate");
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "translatedText", body.getOrDefault("text", ""),
                "targetLanguage", body.getOrDefault("targetLanguage", "en")
        ));
    }

    @PostMapping("/ai/tts")
    public ResponseEntity<Map<String, Object>> tts(@RequestBody Map<String, String> body) {
        String jobId = completeJob("tts");
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "audioBase64", "",
                "mimeType", "audio/wav"
        ));
    }

    private String completeJob(String type) {
        String id = "job-" + UUID.randomUUID().toString().substring(0, 8);
        aiJobRepository.save(AIJob.builder().id(id).type(type).status("completed").build());
        return id;
    }
}
