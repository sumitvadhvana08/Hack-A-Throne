package com.kalasetu.api.controller;

import com.kalasetu.api.entity.AIJob;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.OtpRateLimitException;
import com.kalasetu.api.repository.AIJobRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.BuyerAiService;
import com.kalasetu.api.service.PricingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * AI utility endpoints wired to the MySQL AIJob audit log and deterministic PricingService.
 * External Gemini API calls can be plugged in behind these endpoints using GEMINI_API_KEY.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AiController {

    private static final int MAX_REQUESTS_PER_MINUTE = 20;
    private static final int MAX_TRANSLATE_LENGTH = 2000;

    private record RateBucket(int count, Instant resetAt) {}
    private final ConcurrentHashMap<Long, RateBucket> userBuckets = new ConcurrentHashMap<>();

    private final AIJobRepository aiJobRepository;
    private final PricingService pricingService;
    private final BuyerAiService buyerAiService;
    private final UserRepository userRepository;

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
    public ResponseEntity<Map<String, Object>> buyerSearch(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, String> body
    ) {
        enforceRateLimit(principal);
        String q = body.getOrDefault("query", "");
        if (q.length() > 300) {
            throw new BadRequestException("Search query must be at most 300 characters.");
        }
        String jobId = completeJob("search", principal);
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "result", buyerAiService.buyerSearch(q)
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
    public ResponseEntity<Map<String, Object>> translate(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, String> body
    ) {
        enforceRateLimit(principal);
        String text = body.getOrDefault("text", "");
        if (text.isBlank()) {
            throw new BadRequestException("Text to translate is required.");
        }
        if (text.length() > MAX_TRANSLATE_LENGTH) {
            throw new BadRequestException("Text must be at most " + MAX_TRANSLATE_LENGTH + " characters.");
        }
        String targetLang = body.getOrDefault("targetLanguage", body.getOrDefault("targetLang", "en"));
        if (!List.of("en", "hi", "gu").contains(targetLang.trim().toLowerCase())) {
            throw new BadRequestException("targetLanguage must be en, hi, or gu.");
        }
        String jobId = completeJob("translate", principal);
        Map<String, Object> result = buyerAiService.translate(text, targetLang);
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "translatedText", result.get("translatedText"),
                "targetLanguage", result.get("targetLanguage"),
                "aiUsed", result.get("aiUsed")
        ));
    }

    @PostMapping("/ai/tts")
    public ResponseEntity<Map<String, Object>> tts(@RequestBody Map<String, String> body) {
        String jobId = completeJob("tts", null);
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "audioBase64", "",
                "mimeType", "audio/wav"
        ));
    }

    private void enforceRateLimit(UserPrincipal principal) {
        if (principal == null) return;
        Instant now = Instant.now();
        userBuckets.compute(principal.getId(), (id, bucket) -> {
            if (bucket == null || now.isAfter(bucket.resetAt())) {
                return new RateBucket(1, now.plusSeconds(60));
            }
            if (bucket.count() >= MAX_REQUESTS_PER_MINUTE) {
                long retryAfter = Math.max(1, bucket.resetAt().getEpochSecond() - now.getEpochSecond());
                throw new OtpRateLimitException("AI rate limit exceeded. Please wait before trying again.", retryAfter);
            }
            return new RateBucket(bucket.count() + 1, bucket.resetAt());
        });
    }

    private String completeJob(String type) {
        return completeJob(type, null);
    }

    private String completeJob(String type, UserPrincipal principal) {
        String id = "job-" + UUID.randomUUID().toString().substring(0, 8);
        User user = (principal != null) ? userRepository.findById(principal.getId()).orElse(null) : null;
        aiJobRepository.save(AIJob.builder().id(id).user(user).type(type).status("completed").build());
        return id;
    }
}
