package com.kalasetu.api.controller;

import com.kalasetu.api.dto.ai.CatalogRequest;
import com.kalasetu.api.dto.ai.CatalogResult;
import com.kalasetu.api.dto.ai.ImageAnalysisResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;
import com.kalasetu.api.dto.ai.PricingRequest;
import com.kalasetu.api.dto.ai.PricingResult;
import com.kalasetu.api.dto.ai.TranscribeResult;
import com.kalasetu.api.entity.AIJob;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.OtpRateLimitException;
import com.kalasetu.api.repository.AIJobRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.BuyerAiService;
import com.kalasetu.api.service.PricingService;
import com.kalasetu.api.service.ai.AiJobLogger;
import com.kalasetu.api.service.ai.AiRateLimiter;
import com.kalasetu.api.service.ai.AiResponseCache;
import com.kalasetu.api.service.ai.AiTextService;
import com.kalasetu.api.service.ai.FileValidationService;
import com.kalasetu.api.service.ai.ImageEnhancementService;
import com.kalasetu.api.service.ai.PricingAiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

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
    private final AiTextService aiTextService;
    private final PricingAiService pricingAiService;
    private final ImageEnhancementService imageEnhancementService;
    private final AiRateLimiter aiRateLimiter;
    private final AiResponseCache aiResponseCache;
    private final AiJobLogger aiJobLogger;
    private final FileValidationService fileValidationService;

    @GetMapping("/jobs/{id}")
    public ResponseEntity<Map<String, Object>> getJob(@PathVariable String id) {
        AIJob job = aiJobRepository.findById(id).orElse(null);
        if (job == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(Map.of("job", job));
    }

    @PostMapping("/ai/pricing")
    public ResponseEntity<Map<String, Object>> pricing(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PricingRequest request
    ) {
        Long userId = principal != null ? principal.getId() : null;
        aiRateLimiter.checkAndConsume(userId, "pricing");
        long start = System.currentTimeMillis();

        String cacheKey = aiResponseCache.keyOf("pricing", request.category() + "|" + request.titleEn()
                + "|" + request.rawMaterialCost() + "|" + request.laborHours() + "|" + request.hourlyLaborRate()
                + "|" + request.packagingCost() + "|" + request.transportCost() + "|" + request.desiredMarginPct());
        PricingResult result = aiResponseCache.get(cacheKey, PricingResult.class)
                .orElseGet(() -> {
                    PricingResult computed = pricingAiService.suggestPrice(request);
                    aiResponseCache.put(cacheKey, computed);
                    return computed;
                });
        long duration = System.currentTimeMillis() - start;

        String jobId = "gemini+benchmarks".equals(result.dataOrigin())
                ? aiJobLogger.logSuccess(userId, "pricing", duration)
                : aiJobLogger.logFallback(userId, "pricing", duration, result.dataOrigin());

        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "dataOrigin", result.dataOrigin(),
                "pricing", result
        ));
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
        Long excludeOwnerId = (principal != null && "BUYER".equals(principal.getRole())) ? principal.getId() : null;
        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "result", buyerAiService.buyerSearch(q, excludeOwnerId)
        ));
    }

    @PostMapping(value = "/ai/analyze-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> analyzeImage(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("image") MultipartFile image,
            @RequestParam(value = "categoryHint", defaultValue = "pottery") String categoryHint,
            @RequestParam(value = "language", defaultValue = "en") String language
    ) {
        Long userId = principal != null ? principal.getId() : null;
        aiRateLimiter.checkAndConsume(userId, "analyze_image");
        long start = System.currentTimeMillis();

        FileValidationService.ValidatedImage validated = fileValidationService.validateAndSanitizeImage(image);
        ImageAnalysisResult analysis = imageEnhancementService.analyzeImage(
                validated.bytes(), validated.mimeType(), categoryHint, language
        );
        long duration = System.currentTimeMillis() - start;

        String jobId = "gemini".equals(analysis.dataOrigin())
                ? aiJobLogger.logSuccess(userId, "image_analysis", duration)
                : aiJobLogger.logFallback(userId, "image_analysis", duration, analysis.dataOrigin());

        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "dataOrigin", analysis.dataOrigin(),
                "analysis", analysis
        ));
    }

    @PostMapping(value = "/ai/enhance-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> enhanceImage(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("image") MultipartFile image,
            @RequestParam(value = "backdrop", defaultValue = "white") String backdrop,
            @RequestParam(value = "aspectRatio", defaultValue = "1:1") String aspectRatio,
            @RequestParam(value = "outputSize", defaultValue = "1600") int outputSize,
            @RequestParam(value = "imageStyle", defaultValue = "AUTO") String imageStyle,
            @RequestParam(value = "categoryHint", required = false) String categoryHint
    ) {
        Long userId = principal != null ? principal.getId() : null;
        aiRateLimiter.checkAndConsume(userId, "enhance_image");
        long start = System.currentTimeMillis();

        FileValidationService.ValidatedImage validated = fileValidationService.validateAndSanitizeImage(image);
        ImageEnhanceResult enhanced = imageEnhancementService.enhanceImage(
                userId, validated.bytes(), validated.mimeType(), backdrop, aspectRatio, outputSize, imageStyle, categoryHint
        );
        long duration = System.currentTimeMillis() - start;

        // Note: logs as 'image_analysis' to remain compatible with the existing SQL ENUM on ai_jobs.type
        boolean aiGenerated = "gemini_image".equals(enhanced.method()) || "cloudflare_flux".equals(enhanced.method());
        String jobId = aiGenerated
                ? aiJobLogger.logSuccess(userId, "image_analysis", duration)
                : aiJobLogger.logFallback(userId, "image_analysis", duration, enhanced.method());

        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("jobId", jobId);
        response.put("primaryImage", enhanced.primaryImage());
        response.put("galleryImages", enhanced.galleryImages());
        response.put("originalImageUrl", enhanced.originalImageUrl());
        response.put("sameProductVerified", enhanced.sameProductVerified());
        response.put("detectedProduct", enhanced.detectedProduct());
        response.put("verification", enhanced.verification());
        response.put("warnings", enhanced.warnings());
        response.put("notes", enhanced.notes());
        response.put("width", enhanced.width());
        response.put("height", enhanced.height());
        response.put("durationMs", enhanced.durationMs());
        // Legacy mirrors so the existing UI keeps working before Phase 2
        response.put("enhancedImageUrl", enhanced.enhancedImageUrl());
        response.put("method", enhanced.method());
        response.put("backgroundRemoved", enhanced.backgroundRemoved());
        response.put("colorAccuracyOk", enhanced.colorAccuracyOk());
        response.put("quality", enhanced.quality());
        return ResponseEntity.ok(response);
    }

    @PostMapping(value = "/ai/transcribe", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> transcribe(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("audio") MultipartFile audio,
            @RequestParam(value = "sourceLanguage", defaultValue = "hi") String sourceLanguage
    ) {
        Long userId = principal != null ? principal.getId() : null;
        aiRateLimiter.checkAndConsume(userId, "transcribe");
        long start = System.currentTimeMillis();

        FileValidationService.ValidatedAudio validated = fileValidationService.validateAudio(audio);
        TranscribeResult result = aiTextService.transcribe(validated.bytes(), validated.mimeType(), sourceLanguage);
        long duration = System.currentTimeMillis() - start;

        String jobId = "fallback_simulated".equals(result.dataOrigin())
                ? aiJobLogger.logFallback(userId, "transcribe", duration, "transcribe_fallback")
                : aiJobLogger.logSuccess(userId, "transcribe", duration);

        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("jobId", jobId);
        response.put("transcript", result.transcript());
        response.put("detectedLanguage", result.detectedLanguage());
        if (result.confidence() != null) {
            response.put("confidence", result.confidence());
        }
        response.put("dataOrigin", result.dataOrigin());
        if (result.message() != null) {
            response.put("message", result.message());
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/ai/catalog")
    public ResponseEntity<Map<String, Object>> catalog(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CatalogRequest request
    ) {
        Long userId = principal != null ? principal.getId() : null;
        aiRateLimiter.checkAndConsume(userId, "catalog");
        long start = System.currentTimeMillis();

        String cacheKey = aiResponseCache.keyOf("catalog", request.category() + "|" + request.sourceLanguage()
                + "|" + request.transcript() + "|" + request.extraNotes());
        CatalogResult result = aiResponseCache.get(cacheKey, CatalogResult.class)
                .orElseGet(() -> {
                    CatalogResult generated = aiTextService.generateCatalog(request);
                    aiResponseCache.put(cacheKey, generated);
                    return generated;
                });
        long duration = System.currentTimeMillis() - start;

        String jobId = "fallback_simulated".equals(result.dataOrigin())
                ? aiJobLogger.logFallback(userId, "catalog", duration, "catalog_fallback")
                : aiJobLogger.logSuccess(userId, "catalog", duration);

        return ResponseEntity.ok(Map.of(
                "jobId", jobId,
                "dataOrigin", result.dataOrigin(),
                "catalog", result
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
