package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.dto.ai.ImageAnalysisResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.content.Media;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;
import org.springframework.web.client.RestClient;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Strategy-based image enhancement:
 * - Analysis: always runs fast local Java pre-check, refined by Gemini vision when configured.
 * - Enhance Strategy 1: Gemini Developer API image-editing model (if configured) with color accuracy post-check.
 * - Enhance Strategy 2: pure Java2D studio enhancement (auto-exposure, gentle white balance, backdrop framing).
 */
@Slf4j
@Service
public class GeminiImageEnhancementService implements ImageEnhancementService {

    private final AiProperties aiProperties;
    private final CloudflareImageService cloudflareImageService;
    private final Tier2BgRemovalClient tier2BgRemovalClient;
    private final LocalImagePipeline localPipeline;
    private final ImageVerificationGate verificationGate;
    private final ImageStorageService storageService;
    private final PromptLoader promptLoader;
    private final ObjectMapper objectMapper;
    private final ChatClient chatClient;

    public GeminiImageEnhancementService(
            AiProperties aiProperties,
            CloudflareImageService cloudflareImageService,
            Tier2BgRemovalClient tier2BgRemovalClient,
            LocalImagePipeline localPipeline,
            ImageVerificationGate verificationGate,
            ImageStorageService storageService,
            PromptLoader promptLoader,
            ObjectMapper objectMapper,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider
    ) {
        this.aiProperties = aiProperties;
        this.cloudflareImageService = cloudflareImageService;
        this.tier2BgRemovalClient = tier2BgRemovalClient;
        this.localPipeline = localPipeline;
        this.verificationGate = verificationGate;
        this.storageService = storageService;
        this.promptLoader = promptLoader;
        this.objectMapper = objectMapper;
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        this.chatClient = builder != null ? builder.build() : null;
    }

    @Override
    public ImageAnalysisResult analyzeImage(byte[] imageBytes, String mimeType, String categoryHint, String language) {
        String lang = normalizeLang(language);
        String cat = categoryHint == null || categoryHint.isBlank() ? "handicraft" : categoryHint.trim();

        BufferedImage decoded = decode(imageBytes);
        LocalImagePipeline.LocalMetrics local = decoded != null
                ? localPipeline.analyze(decoded, lang)
                : new LocalImagePipeline.LocalMetrics(70, 70, 70, false, List.of(), List.of(), List.of("Ensure bright daylight and steady framing."));

        if (!aiProperties.isConfigured() || chatClient == null) {
            aiProperties.setLastCallStatus("key_missing");
            return new ImageAnalysisResult(
                    local.qualityScore(),
                    local.lightingScore(),
                    local.blurScore(),
                    local.backgroundCluttered(),
                    true,
                    cat,
                    local.dominantColors(),
                    local.issues(),
                    local.tips(),
                    "white",
                    "local_precheck"
            );
        }

        String prompt = promptLoader.load("image_analyze.txt", Map.of(
                "language", lang,
                "categoryHint", cat
        ));

        String reqId = "img-" + UUID.randomUUID().toString().substring(0, 8);
        long callStart = System.currentTimeMillis();
        log.info(">>> [GEMINI CALL] requestId={} ts={} feature=analyze_image model={} category={} lang={} imageBytes={}",
                reqId, Instant.now(), aiProperties.getVisionModel(), cat, lang, imageBytes.length);
        try {
            String raw = chatClient.prompt()
                    .user(u -> u
                            .text(prompt)
                            .media(new Media(MimeTypeUtils.parseMimeType(mimeType), new ByteArrayResource(imageBytes))))
                    .call()
                    .content();

            log.info("<<< [GEMINI RESPONSE] requestId={} ts={} feature=analyze_image model={} durationMs={} response={}",
                    reqId, Instant.now(), aiProperties.getVisionModel(), System.currentTimeMillis() - callStart, preview(raw));
            JsonNode node = parseJson(raw);
            List<String> issues = readStringList(node.path("issues"), local.issues());
            List<String> tips = readStringList(node.path("userTips"), local.tips());

            aiProperties.setLastCallStatus("200_ok");
            return new ImageAnalysisResult(
                    clampInt(node.path("qualityScore").asInt(local.qualityScore()), 0, 100),
                    clampInt(node.path("lightingScore").asInt(local.lightingScore()), 0, 100),
                    clampInt(node.path("blurScore").asInt(local.blurScore()), 0, 100),
                    node.path("backgroundCluttered").asBoolean(local.backgroundCluttered()),
                    node.path("productDetected").asBoolean(true),
                    node.path("detectedCategory").asText(cat),
                    local.dominantColors(),
                    issues,
                    tips,
                    normalizeBackdrop(node.path("recommendedBackdrop").asText("white")),
                    "gemini"
            );
        } catch (Exception ex) {
            log.warn("Gemini image analysis failed, using local pre-check: {}", ex.getClass().getSimpleName());
            aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
            return new ImageAnalysisResult(
                    local.qualityScore(),
                    local.lightingScore(),
                    local.blurScore(),
                    local.backgroundCluttered(),
                    true,
                    cat,
                    local.dominantColors(),
                    local.issues(),
                    local.tips(),
                    "white",
                    "local_precheck"
            );
        }
    }

    @Override
    public ImageEnhanceResult enhanceImage(
            Long userId,
            byte[] imageBytes,
            String mimeType,
            String backdrop,
            String aspectRatio,
            int outputSize
    ) {
        long start = System.currentTimeMillis();
        String safeBackdrop = normalizeBackdrop(backdrop);
        String safeAspect = normalizeAspect(aspectRatio);
        int safeSize = Math.max(512, Math.min(1600, outputSize));
        String origExt = "image/png".equals(mimeType) ? "png" : "jpg";
        String originalUrl = storageService.store(userId, imageBytes, origExt);

        BufferedImage origImg = decode(imageBytes);
        List<String> notes = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        // Stage A + Cloudflare FLUX.1 Schnell (when configured):
        // Describe the real product via Gemini vision first, then generate a studio photo with Cloudflare.
        // Per user requirement, ALWAYS return the generated AI image to the UI (with a clear warning if similarity is low).
        if (cloudflareImageService.isConfigured() && origImg != null) {
            StageAInfo stageA = understandProduct(imageBytes, mimeType, origImg);
            String backdropDesc = backdropDescription(safeBackdrop);
            String colorsText = stageA.dominantColors().isEmpty()
                    ? "original product colors"
                    : String.join(", ", stageA.dominantColors());

            String prompt = promptLoader.load("image-edit-v2.txt", Map.of(
                    "productType", stageA.productType(),
                    "patternDescription", stageA.patternDescription(),
                    "colorNames", colorsText,
                    "backdropDescription", backdropDesc,
                    "aspectRatio", safeAspect,
                    "lightingLine", lightingLineFor(stageA.detectedCategory())
            ));

            int[] targetDims = localPipeline.resolveDimensions(safeAspect, Math.min(1024, safeSize));
            CloudflareImageService.GenerationResult cf = cloudflareImageService.editImage(
                    imageBytes, mimeType, prompt, targetDims[0], targetDims[1]
            );
            if (cf.isSuccess()) {
                BufferedImage cfImg = decode(cf.imageBytes());
                String ext = cf.extension() != null ? cf.extension() : "jpg";
                String enhancedUrl = storageService.store(userId, cf.imageBytes(), ext);
                int outW = cfImg != null ? cfImg.getWidth() : targetDims[0];
                int outH = cfImg != null ? cfImg.getHeight() : targetDims[1];

                ImageVerificationGate.VerificationResult check = cfImg != null
                        ? verificationGate.verify(origImg, cfImg, safeAspect)
                        : new ImageVerificationGate.VerificationResult(false, 999, 64, false, "Could not decode output for check");
                boolean colorOk = check.colorDistanceDeltaE() <= ImageVerificationGate.MAX_CIELAB_DELTA_E;

                if (!check.passed()) {
                    warnings.add("AI_SIMILARITY_LOW");
                    notes.add("AI generated a studio image that may differ from your original photo (" + check.reason() + "). Please compare before publishing.");
                } else {
                    notes.add(cloudflareImageService.isImageToImageModel()
                            ? "Identity-locked studio image edited from your original photo via Cloudflare FLUX.2."
                            : "Studio image generated by Cloudflare Workers AI.");
                }

                return new ImageEnhanceResult(
                        enhancedUrl,
                        originalUrl,
                        "cloudflare_flux",
                        true,
                        colorOk,
                        check.passed(),
                        new ImageEnhanceResult.DetectedProduct(stageA.productType(), stageA.detectedCategory(), stageA.confidence()),
                        new ImageEnhanceResult.QualityMetrics(88, 90, 90),
                        warnings,
                        outW,
                        outH,
                        System.currentTimeMillis() - start,
                        notes
                );
            } else if (cf.errorNote() != null) {
                notes.add(cf.errorNote());
            }
        }

        if (origImg == null) {
            return new ImageEnhanceResult(
                    originalUrl,
                    originalUrl,
                    "java_basic",
                    false,
                    true,
                    true,
                    new ImageEnhanceResult.DetectedProduct("unknown", "other", 0.0),
                    new ImageEnhanceResult.QualityMetrics(0, 0, 0),
                    List.of("UNSUPPORTED_FORMAT"),
                    0,
                    0,
                    System.currentTimeMillis() - start,
                    List.of("Basic enhancement skipped because image decoder could not read this format.")
            );
        }

        // Tier 2: Real AI segmentation (rembg) when kalasetu.ai.bg-removal-url is configured & running
        if (tier2BgRemovalClient.isConfigured()) {
            BufferedImage aiMatte = tier2BgRemovalClient.removeBackground(imageBytes, mimeType);
            if (aiMatte != null) {
                BufferedImage composite = localPipeline.composeStudioFromAlpha(aiMatte, safeBackdrop, safeAspect, Math.max(1024, safeSize));
                ImageVerificationGate.VerificationResult aiCheck = verificationGate.verify(origImg, composite, safeAspect);
                byte[] outBytes = encodeJpeg(composite);
                String enhancedUrl = storageService.store(userId, outBytes, "jpg");
                notes.add("AI studio cutout applied via segmentation model (real product pixels preserved).");
                return new ImageEnhanceResult(
                        enhancedUrl,
                        originalUrl,
                        "ai_cutout",
                        true,
                        aiCheck.colorDistanceDeltaE() <= ImageVerificationGate.MAX_CIELAB_DELTA_E,
                        aiCheck.passed(),
                        new ImageEnhanceResult.DetectedProduct("original product", "auto", 1.0),
                        new ImageEnhanceResult.QualityMetrics(88, 90, 92),
                        warnings,
                        composite.getWidth(),
                        composite.getHeight(),
                        System.currentTimeMillis() - start,
                        notes
                );
            }
        }

        // Tier 3 / Stage D: Safe product-preserving cutout (uniform bg) or studio framing (complex bg)
        LocalImagePipeline.StageDOutcome stageD = localPipeline.enhanceWithSafeCutout(origImg, safeBackdrop, safeAspect, safeSize);
        ImageVerificationGate.VerificationResult check = verificationGate.verify(origImg, stageD.image(), safeAspect);
        byte[] enhancedBytes = encodeJpeg(stageD.image());
        String enhancedUrl = storageService.store(userId, enhancedBytes, "jpg");

        notes.addAll(stageD.notes());
        if (!check.passed()) {
            warnings.add("CHECK_NOTICE");
            notes.add("Compare colors and framing with the real product (" + check.reason() + ").");
        }

        return new ImageEnhanceResult(
                enhancedUrl,
                originalUrl,
                stageD.method(),
                stageD.backgroundRemoved(),
                check.colorDistanceDeltaE() <= ImageVerificationGate.MAX_CIELAB_DELTA_E,
                check.passed(),
                new ImageEnhanceResult.DetectedProduct("original product", "auto", 1.0),
                new ImageEnhanceResult.QualityMetrics(80, stageD.backgroundRemoved() ? 82 : 70, 90),
                warnings,
                stageD.image().getWidth(),
                stageD.image().getHeight(),
                System.currentTimeMillis() - start,
                notes
        );
    }

    record QuotaErrorInfo(
            String status,
            List<String> quotaMetrics,
            List<String> quotaIds,
            String model,
            String retryDelay,
            long retryDelaySeconds,
            boolean zeroQuota,
            boolean dailyExhausted,
            boolean retryable
    ) {}

    private record GeminiEditOutcome(byte[] bytes, String errorNote) {}

    private static final int MAX_TEMP_429_RETRIES = 2;
    private static final long MAX_RETRY_SLEEP_MS = 10_000L;

    QuotaErrorInfo parseQuotaError(String rawBody, String fallbackModel) {
        if (rawBody == null || rawBody.isBlank()) {
            return new QuotaErrorInfo("RESOURCE_EXHAUSTED", List.of(), List.of(), fallbackModel, null, -1, false, false, false);
        }
        try {
            JsonNode err = objectMapper.readTree(rawBody).path("error");
            String status = err.path("status").asText("RESOURCE_EXHAUSTED");
            String msg = err.path("message").asText("").toLowerCase();

            List<String> metrics = new ArrayList<>();
            List<String> quotaIds = new ArrayList<>();
            String model = fallbackModel;
            String retryDelay = null;
            long retryDelaySeconds = -1;

            JsonNode details = err.path("details");
            if (details.isArray()) {
                for (JsonNode d : details) {
                    String type = d.path("@type").asText("");
                    if (type.endsWith("QuotaFailure") && d.path("violations").isArray()) {
                        for (JsonNode v : d.path("violations")) {
                            String m = v.path("quotaMetric").asText("");
                            if (!m.isBlank()) metrics.add(m);
                            String qid = v.path("quotaId").asText("");
                            if (!qid.isBlank()) quotaIds.add(qid);
                            String dimModel = v.path("quotaDimensions").path("model").asText("");
                            if (!dimModel.isBlank()) model = dimModel;
                        }
                    } else if (type.endsWith("RetryInfo") && d.has("retryDelay")) {
                        retryDelay = d.path("retryDelay").asText(null);
                        retryDelaySeconds = parseRetryDelaySeconds(retryDelay);
                    }
                }
            }

            boolean zeroQuota = msg.contains("limit: 0") || msg.contains("limit:0");
            boolean dailyExhausted = quotaIds.stream().anyMatch(q -> q.toLowerCase().contains("perday"))
                    || msg.contains("per day limit") || msg.contains("daily limit");
            // Retry ONLY for short temporary per-minute rate limits — never for zero-quota or daily exhaustion
            boolean retryable = !zeroQuota && !dailyExhausted && (retryDelaySeconds < 0 || retryDelaySeconds <= 30);

            return new QuotaErrorInfo(status, metrics, quotaIds, model, retryDelay, retryDelaySeconds, zeroQuota, dailyExhausted, retryable);
        } catch (Exception ex) {
            return new QuotaErrorInfo("RESOURCE_EXHAUSTED", List.of(), List.of(), fallbackModel, null, -1, false, false, false);
        }
    }

    private long parseRetryDelaySeconds(String retryDelay) {
        if (retryDelay == null || retryDelay.isBlank()) return -1;
        String cleaned = retryDelay.trim().toLowerCase().replace("s", "");
        try {
            return (long) Math.ceil(Double.parseDouble(cleaned));
        } catch (NumberFormatException ex) {
            return -1;
        }
    }

    // Image generation moved to CloudflareImageService (FLUX.1 Schnell).
    // QuotaErrorInfo & parseQuotaError kept for unit tests and Gemini error diagnostics.

    private record StageAInfo(
            String productType,
            String detectedCategory,
            List<String> dominantColors,
            String patternDescription,
            double confidence
    ) {}

    private StageAInfo understandProduct(byte[] imageBytes, String mimeType, BufferedImage origImg) {
        LocalImagePipeline.LocalMetrics local = localPipeline.analyze(origImg, "en");
        StageAInfo fallback = new StageAInfo(
                "handcrafted Indian artisan product",
                "other",
                local.dominantColors(),
                "original handcrafted details and texture",
                0.5
        );
        if (!aiProperties.isConfigured() || chatClient == null) {
            return fallback;
        }
        String reqId = "stgA-" + UUID.randomUUID().toString().substring(0, 8);
        long callStart = System.currentTimeMillis();
        try {
            String prompt = promptLoader.load("image-understand.txt", Map.of());
            log.info(">>> [GEMINI CALL] requestId={} ts={} feature=stage_a_understand model={} imageBytes={}",
                    reqId, Instant.now(), aiProperties.getVisionModel(), imageBytes.length);
            String raw = chatClient.prompt()
                    .user(u -> u
                            .text(prompt)
                            .media(new Media(MimeTypeUtils.parseMimeType(mimeType), new ByteArrayResource(imageBytes))))
                    .call()
                    .content();
            log.info("<<< [GEMINI RESPONSE] requestId={} ts={} feature=stage_a_understand model={} durationMs={} response={}",
                    reqId, Instant.now(), aiProperties.getVisionModel(), System.currentTimeMillis() - callStart, preview(raw));
            aiProperties.setLastCallStatus("200_ok");

            JsonNode node = parseJson(raw);
            String type = node.path("productType").asText("handcrafted Indian artisan product").trim();
            String cat = node.path("detectedCategory").asText("other").trim().toLowerCase();
            String pattern = node.path("patternDescription").asText("original handcrafted details").trim();
            double conf = node.path("confidence").asDouble(0.8);
            List<String> colors = readStringList(node.path("dominantColors"), local.dominantColors());
            return new StageAInfo(type.isBlank() ? "handcrafted Indian artisan product" : type, cat, colors, pattern, conf);
        } catch (Exception ex) {
            aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
            log.warn("<<< [GEMINI RESPONSE] requestId={} feature=stage_a_understand error={} (using local colors)",
                    reqId, ex.getClass().getSimpleName());
            return fallback;
        }
    }

    private String backdropDescription(String backdrop) {
        if (backdrop == null) return "pure white (#FFFFFF)";
        return switch (backdrop.trim().toLowerCase()) {
            case "stone" -> "soft warm grey stone (#E7E3DC)";
            case "linen" -> "warm cream linen (#F3EBDD)";
            case "ice" -> "pale ice blue (#EAF2FB)";
            default -> "pure white (#FFFFFF)";
        };
    }

    private String lightingLineFor(String category) {
        if (category == null) return "Use soft, even studio daylight.";
        return switch (category.trim().toLowerCase()) {
            case "pottery", "ceramic" -> "Keep the glossy glaze highlights soft and the base contact shadow natural.";
            case "textile" -> "Keep the weave, zari, and thread colors exact and true to daylight.";
            case "metalwork" -> "Preserve engraving detail and metal tone while avoiding blown highlights.";
            case "wood" -> "Preserve wood grain, carving detail, and natural warm tones.";
            case "jewelry" -> "Keep fine details sharp and preserve stone colors and metal tone.";
            default -> "Use soft, even studio daylight to show true texture and color.";
        };
    }

    private BufferedImage decode(byte[] bytes) {
        try {
            return ImageIO.read(new ByteArrayInputStream(bytes));
        } catch (Exception ex) {
            return null;
        }
    }

    private byte[] encodeJpeg(BufferedImage img) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(img, "jpg", baos);
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to encode enhanced image.", ex);
        }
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

    private List<String> readStringList(JsonNode node, List<String> fallback) {
        if (node == null || !node.isArray() || node.isEmpty()) return fallback;
        List<String> out = new ArrayList<>();
        for (JsonNode n : node) {
            String s = n.asText("").trim();
            if (!s.isBlank()) out.add(s);
        }
        return out.isEmpty() ? fallback : out;
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "en";
        String l = lang.trim().toLowerCase();
        return ("hi".equals(l) || "gu".equals(l) || "en".equals(l)) ? l : "en";
    }

    private String normalizeBackdrop(String b) {
        if (b == null) return "white";
        String v = b.trim().toLowerCase();
        return ("stone".equals(v) || "linen".equals(v) || "ice".equals(v) || "white".equals(v)) ? v : "white";
    }

    private String normalizeAspect(String a) {
        if (a == null) return "1:1";
        String v = a.trim();
        return ("4:3".equals(v) || "4:5".equals(v) || "1:1".equals(v)) ? v : "1:1";
    }

    private int clampInt(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }

    private String preview(String raw) {
        if (raw == null) return "null";
        String clean = raw.replaceAll("\\s+", " ").trim();
        return clean.length() > 350 ? clean.substring(0, 350) + "..." : clean;
    }
}
