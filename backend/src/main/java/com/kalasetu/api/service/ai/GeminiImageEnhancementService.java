package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.dto.ai.ImageAnalysisResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.DetectedProduct;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.GalleryImage;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.JudgeVerdict;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.PrimaryImage;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.QualityMetrics;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.VerificationDetails;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.content.Media;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Identity-locked v3 image enhancement pipeline supporting STUDIO | LIFESTYLE | AUTO modes:
 * 1. Stage A (Gemini vision, image-understand.txt): extracts visible-only product facts.
 *    Flags CATEGORY_MISMATCH vs user hint (never injects user dropdown into prompts) and
 *    skips generation on LOW_CONFIDENCE / !productDetected.
 * 2. Prompt assembly: verbatim image-master-v3.txt (LIFESTYLE) or image-master-v3-studio.txt
 *    (STUDIO) filled via String.replace("{{name}}", value) with SceneRecipeLoader recipes.
 * 3. Candidate generation via CloudflareImageService (FLUX.2 image-to-image, input_image_0)
 *    with up to 2 candidates + 1 retry on verification failure + upscale to >= 1600px long edge.
 * 4. Strict verification gate: masked CIELAB + perceptual hash + normalized silhouette IoU +
 *    Gemini vision AI judge (image-judge.txt). Never returns an image that failed verification!
 *    - LIFESTYLE failure drops lifestyle image (LIFESTYLE_REJECTED_USING_STUDIO).
 *    - STUDIO failure falls back to Tier 2 (ai_cutout), then Tier 3 (java_cutout / java_basic).
 */
@Slf4j
@Service
public class GeminiImageEnhancementService implements ImageEnhancementService {

    private static final String PROMPT_VERSION = "v3";
    private static final String RETRY_SENTENCE =
            "\n\nThe previous result changed the product. Keep the product pixel-faithful to the uploaded photo; change only the scene.";
    private static final double MIN_PRODUCT_CONFIDENCE = 0.40;
    private static final int MAX_TEMP_429_RETRIES = 2;

    private final AiProperties aiProperties;
    private final CloudflareImageService cloudflareImageService;
    private final Tier2BgRemovalClient tier2BgRemovalClient;
    private final LocalImagePipeline localPipeline;
    private final ImageVerificationGate verificationGate;
    private final ImageStorageService storageService;
    private final PromptLoader promptLoader;
    private final SceneRecipeLoader sceneRecipeLoader;
    private final AiResponseCache responseCache;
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
            SceneRecipeLoader sceneRecipeLoader,
            AiResponseCache responseCache,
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
        this.sceneRecipeLoader = sceneRecipeLoader;
        this.responseCache = responseCache;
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
                    local.qualityScore(), local.lightingScore(), local.blurScore(),
                    local.backgroundCluttered(), true, cat,
                    local.dominantColors(), local.issues(), local.tips(),
                    "white", "local_precheck"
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
                    local.dominantColors(), issues, tips,
                    normalizeBackdrop(node.path("recommendedBackdrop").asText("white")),
                    "gemini"
            );
        } catch (Exception ex) {
            log.warn("Gemini image analysis failed, using local pre-check: {}", ex.getClass().getSimpleName());
            aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
            return new ImageAnalysisResult(
                    local.qualityScore(), local.lightingScore(), local.blurScore(),
                    local.backgroundCluttered(), true, cat,
                    local.dominantColors(), local.issues(), local.tips(),
                    "white", "local_precheck"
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
            int outputSize,
            String imageStyle,
            String categoryHint
    ) {
        long start = System.currentTimeMillis();
        String safeBackdrop = normalizeBackdrop(backdrop);
        String safeAspect = normalizeAspect(aspectRatio);
        String safeStyle = normalizeStyle(imageStyle);
        int targetLongEdge = Math.max(1024, Math.min(2048,
                outputSize >= 1200 ? outputSize : aiProperties.getImageOutputLongEdge()));

        // Per-request SHA-256 cache includes actual image bytes + mode + backdrop + ratio + version + allowModels + userId
        String cacheKey = buildCacheKey(userId, imageBytes, safeStyle, safeBackdrop, safeAspect, targetLongEdge);
        Optional<ImageEnhanceResult> cached = responseCache.get(cacheKey, ImageEnhanceResult.class);
        if (cached.isPresent()) {
            log.info("<<< [IMAGE CACHE HIT] mode={} backdrop={} ratio={} version={}", safeStyle, safeBackdrop, safeAspect, PROMPT_VERSION);
            return cached.get();
        }

        String origExt = "image/png".equals(mimeType) ? "png" : "jpg";
        String originalUrl = storageService.store(userId, imageBytes, origExt);
        BufferedImage origImg = decode(imageBytes);

        if (origImg == null) {
            return buildResult(
                    new PrimaryImage(originalUrl, "java_basic", "STUDIO", false, "java_basic"),
                    List.of(),
                    originalUrl,
                    false,
                    new DetectedProduct("unknown", "other", 0.0),
                    new VerificationDetails(999.0, 0.0, 64, false, false, null, true, "Image decoder could not read this format."),
                    List.of("UNSUPPORTED_FORMAT"),
                    List.of("Basic enhancement skipped because image decoder could not read this format."),
                    0, 0, System.currentTimeMillis() - start,
                    false, new QualityMetrics(0, 0, 0)
            );
        }

        List<String> notes = new ArrayList<>();
        Set<String> warnings = new LinkedHashSet<>();

        // Stage A: understand the real product strictly from the photo
        StageAInfo stageA = understandProduct(imageBytes, mimeType, origImg);
        DetectedProduct detected = new DetectedProduct(stageA.productType(), stageA.detectedCategory(), stageA.confidence());

        // Compare user's dropdown hint against detected category (never inject dropdown into prompt!)
        if (hasCategoryMismatch(categoryHint, stageA.detectedCategory(), stageA.confidence())) {
            warnings.add("CATEGORY_MISMATCH");
            notes.add("Photo looks like " + stageA.detectedCategory() + " (" + stageA.productType() + ").");
        }

        // Low-confidence / no-product short-circuit: do not invent a product!
        if (!stageA.productDetected() || stageA.confidence() < MIN_PRODUCT_CONFIDENCE) {
            warnings.add("LOW_CONFIDENCE");
            notes.add("Place the product in the center and retake the photo.");
            return cacheAndReturn(cacheKey, buildResult(
                    new PrimaryImage(originalUrl, "java_basic", "STUDIO", false, "java_basic"),
                    List.of(),
                    originalUrl,
                    false,
                    detected,
                    new VerificationDetails(0.0, 0.0, 0, true, false, null, true, "Product detection confidence too low."),
                    new ArrayList<>(warnings),
                    notes,
                    origImg.getWidth(), origImg.getHeight(),
                    System.currentTimeMillis() - start,
                    false,
                    new QualityMetrics(50, 50, 50)
            ));
        }

        Optional<SceneRecipeLoader.SceneRecipe> matchedRecipe =
                sceneRecipeLoader.match(stageA.productType(), stageA.detectedCategory());
        boolean canRunLifestyle = matchedRecipe.isPresent() && matchedRecipe.get().safeForAuto();

        boolean wantStudio = true;
        boolean wantLifestyle = "LIFESTYLE".equals(safeStyle)
                || ("AUTO".equals(safeStyle) && canRunLifestyle);

        // If user asked for LIFESTYLE but no safe recipe matched, fall back to STUDIO honestly
        if ("LIFESTYLE".equals(safeStyle) && !canRunLifestyle) {
            wantLifestyle = false;
            notes.add("No safe lifestyle scene matched this product type; creating a clean studio photo instead.");
        }

        PrimaryImage primaryImage = null;
        VerificationDetails primaryVerification = null;
        List<GalleryImage> galleryImages = new ArrayList<>();
        int outW = targetLongEdge;
        int outH = targetLongEdge;
        boolean primaryBgRemoved = false;

        // AI generation path (Cloudflare FLUX.2 image-to-image using input_image_0)
        if (cloudflareImageService.isConfigured() && cloudflareImageService.isImageToImageModel()) {
            // 1. Primary STUDIO photo (safe, marketplace/GeM standard)
            if (wantStudio) {
                CandidateOutcome studioOut = generateAndVerify(
                        userId, imageBytes, mimeType, origImg, stageA,
                        "STUDIO", safeBackdrop, safeAspect, targetLongEdge,
                        Optional.empty(), false
                );
                if (studioOut.passed() && studioOut.url() != null) {
                    primaryImage = new PrimaryImage(studioOut.url(), "cloudflare_flux", "STUDIO", true, "ai_generated_scene");
                    primaryVerification = studioOut.verification();
                    outW = studioOut.width();
                    outH = studioOut.height();
                    primaryBgRemoved = true;
                    notes.add("Identity-locked AI studio photo verified against your original product.");
                } else {
                    warnings.add("AI_REJECTED_USING_CUTOUT");
                    notes.add("AI studio candidates did not pass verification (" + studioOut.failureSummary() + "). Using safe product-preserving fallback.");
                    primaryVerification = studioOut.verification();
                }
            }

            // 2. Additional LIFESTYLE scene (gallery image) — never shown if it fails verification!
            if (wantLifestyle) {
                SceneRecipeLoader.SceneRecipe recipe = matchedRecipe.get();
                boolean allowPeopleHere = aiProperties.isAllowModels() && stageA.isWearable() && recipe.allowPeopleIfEnabled();
                CandidateOutcome lifeOut = generateAndVerify(
                        userId, imageBytes, mimeType, origImg, stageA,
                        "LIFESTYLE", safeBackdrop, safeAspect, targetLongEdge,
                        Optional.of(recipe), allowPeopleHere
                );
                if (lifeOut.passed() && lifeOut.url() != null) {
                    galleryImages.add(new GalleryImage(lifeOut.url(), "cloudflare_flux", "LIFESTYLE", true, "ai_generated_scene"));
                    notes.add("AI-generated lifestyle scene verified (props are for display only, not included in sale).");
                } else {
                    warnings.add("LIFESTYLE_REJECTED_USING_STUDIO");
                    notes.add("Lifestyle scene was rejected by verification (" + lifeOut.failureSummary() + "); keeping clean studio photo only.");
                }
            }
        } else if (!cloudflareImageService.isConfigured()) {
            notes.add("AI scene generator is not configured on the server. Using product-preserving cutout/basic enhancement.");
        }

        // Fallback if AI studio was unconfigured or rejected: Tier 2 (ai_cutout) -> Tier 3 (java_cutout / java_basic)
        if (primaryImage == null) {
            FallbackOutcome fb = runSafeFallback(userId, imageBytes, mimeType, origImg, safeBackdrop, safeAspect, targetLongEdge);
            primaryImage = new PrimaryImage(fb.url(), fb.method(), "STUDIO", false, fb.imageOrigin());
            primaryBgRemoved = fb.backgroundRemoved();
            outW = fb.width();
            outH = fb.height();
            notes.addAll(fb.notes());
            if (primaryVerification == null) {
                primaryVerification = new VerificationDetails(
                        fb.check().colorDistanceDeltaE(),
                        fb.check().silhouetteIoU(),
                        fb.check().hashDistance(),
                        fb.check().aspectOk(),
                        fb.check().passed(),
                        null,
                        true,
                        fb.check().reason()
                );
            }
        }

        boolean verified = primaryVerification != null && primaryVerification.passed();
        QualityMetrics quality = new QualityMetrics(
                "ai_generated_scene".equals(primaryImage.imageOrigin()) ? 92 : 82,
                primaryBgRemoved ? 90 : 72,
                92
        );

        ImageEnhanceResult result = buildResult(
                primaryImage,
                galleryImages,
                originalUrl,
                verified,
                detected,
                primaryVerification,
                new ArrayList<>(warnings),
                notes,
                outW,
                outH,
                System.currentTimeMillis() - start,
                primaryBgRemoved,
                quality
        );
        return cacheAndReturn(cacheKey, result);
    }

    private record CandidateOutcome(
            boolean passed,
            String url,
            int width,
            int height,
            VerificationDetails verification,
            double score,
            String failureSummary
    ) {}

    private CandidateOutcome generateAndVerify(
            Long userId,
            byte[] imageBytes,
            String mimeType,
            BufferedImage origImg,
            StageAInfo stageA,
            String mode,
            String backdrop,
            String aspectRatio,
            int targetLongEdge,
            Optional<SceneRecipeLoader.SceneRecipe> recipeOpt,
            boolean allowPeople
    ) {
        boolean isLifestyle = "LIFESTYLE".equals(mode);
        String peoplePolicy = aiProperties.effectivePeoplePolicy(allowPeople);
        String sceneDirection = isLifestyle && recipeOpt.isPresent()
                ? recipeOpt.get().toSceneDirection()
                : "Clean, seamless " + backdropDescription(backdrop) + " professional studio backdrop with a soft natural contact shadow beneath the product. " + lightingLineFor(stageA.detectedCategory());

        String template = isLifestyle ? "image-master-v3.txt" : "image-master-v3-studio.txt";
        String basePrompt = promptLoader.load(template, Map.of(
                "productType", stageA.productType(),
                "detectedCategory", stageA.detectedCategory(),
                "patternDescription", stageA.patternDescription(),
                "colorNames", formatColors(stageA),
                "materialAppearance", stageA.materialAppearance(),
                "shapeDescription", stageA.shapeDescription(),
                "typicalUse", stageA.typicalUse(),
                "sceneDirection", sceneDirection,
                "aspectRatio", aspectRatio,
                "peoplePolicy", peoplePolicy
        ));

        int[] cfDims = localPipeline.resolveDimensions(aspectRatio, 1024);
        int maxCandidates = Math.max(1, Math.min(2, aiProperties.getImageCandidates()));

        CandidateOutcome bestPassing = null;
        CandidateOutcome lastRejected = null;

        // Round 0: up to maxCandidates (2 if quota allows). Round 1: single retry after failure with strict sentence.
        for (int round = 0; round < 2; round++) {
            String promptToUse = (round == 0) ? basePrompt : (basePrompt + RETRY_SENTENCE);
            int callsThisRound = (round == 0) ? maxCandidates : 1;

            for (int c = 0; c < callsThisRound; c++) {
                CloudflareImageService.GenerationResult cf =
                        cloudflareImageService.editImage(imageBytes, mimeType, promptToUse, cfDims[0], cfDims[1]);
                if (!cf.isSuccess()) {
                    // Stop immediately on quota/auth/network error — never loop!
                    VerificationDetails vd = new VerificationDetails(999.0, 0.0, 64, false, false, null, true,
                            cf.errorNote() != null ? cf.errorNote() : "AI generation failed.");
                    return bestPassing != null
                            ? bestPassing
                            : new CandidateOutcome(false, null, 0, 0, vd, -1, vd.reason());
                }

                BufferedImage rawOut = decode(cf.imageBytes());
                if (rawOut == null) {
                    lastRejected = new CandidateOutcome(false, null, 0, 0,
                            new VerificationDetails(999.0, 0.0, 64, false, false, null, true, "Could not decode AI output."),
                            -1, "Could not decode AI output");
                    continue;
                }

                // Upscale to >= 1600px on long side in requested aspect ratio
                BufferedImage upscaled = localPipeline.upscaleIfNeeded(rawOut, targetLongEdge);
                byte[] outBytes = encodeJpeg(upscaled);

                // Checks 1–2: masked product-region metrics (CIELAB, silhouette IoU, perceptual hash)
                ImageVerificationGate.VerificationResult maskCheck =
                        verificationGate.verifyMasked(origImg, upscaled, aspectRatio, stageA.hasOpening(), isLifestyle);

                // Check 3: Gemini vision AI judge (only run when pixel/mask check passes to save quota!)
                JudgeVerdict judge = null;
                boolean judgeSkipped = true;
                String judgeRejectReason = null;
                if (maskCheck.passed()) {
                    JudgeCallOutcome jo = runAiJudge(imageBytes, mimeType, outBytes, "image/jpeg", mode, peoplePolicy);
                    judge = jo.verdict();
                    judgeSkipped = jo.skipped();
                    judgeRejectReason = verificationGate.evaluateJudge(judge, allowPeople);
                }

                boolean passed = maskCheck.passed() && judgeRejectReason == null;
                String reason = !maskCheck.passed()
                        ? maskCheck.reason()
                        : (judgeRejectReason != null ? judgeRejectReason : "OK");
                VerificationDetails vd = new VerificationDetails(
                        maskCheck.colorDistanceDeltaE(),
                        maskCheck.silhouetteIoU(),
                        maskCheck.hashDistance(),
                        maskCheck.aspectOk(),
                        passed,
                        judge,
                        judgeSkipped,
                        reason
                );

                if (passed) {
                    double score = verificationGate.scoreCandidate(maskCheck, judge);
                    if (bestPassing == null || score > bestPassing.score()) {
                        String url = storageService.store(userId, outBytes, "jpg");
                        bestPassing = new CandidateOutcome(true, url, upscaled.getWidth(), upscaled.getHeight(), vd, score, "OK");
                    }
                } else {
                    lastRejected = new CandidateOutcome(false, null, upscaled.getWidth(), upscaled.getHeight(), vd, -1, reason);
                    log.warn("<<< [VERIFY REJECTED] mode={} round={} cand={} deltaE={} iou={} hash={} judgeSkipped={} reason={}",
                            mode, round, c, vd.colorDistance(), vd.silhouetteIoU(), vd.hashDistance(), vd.judgeSkipped(), reason);
                }
            }

            if (bestPassing != null) {
                return bestPassing;
            }
        }
        return lastRejected != null
                ? lastRejected
                : new CandidateOutcome(false, null, 0, 0,
                new VerificationDetails(999.0, 0.0, 64, false, false, null, true, "No candidate passed verification."),
                -1, "No candidate passed verification.");
    }

    private record FallbackOutcome(
            String url,
            String method,
            String imageOrigin,
            boolean backgroundRemoved,
            int width,
            int height,
            ImageVerificationGate.VerificationResult check,
            List<String> notes
    ) {}

    private FallbackOutcome runSafeFallback(
            Long userId,
            byte[] imageBytes,
            String mimeType,
            BufferedImage origImg,
            String safeBackdrop,
            String safeAspect,
            int targetLongEdge
    ) {
        List<String> notes = new ArrayList<>();
        if (tier2BgRemovalClient.isConfigured()) {
            BufferedImage aiMatte = tier2BgRemovalClient.removeBackground(imageBytes, mimeType);
            if (aiMatte != null) {
                BufferedImage composite = localPipeline.composeStudioFromAlpha(aiMatte, safeBackdrop, safeAspect, targetLongEdge);
                ImageVerificationGate.VerificationResult check = verificationGate.verifyMasked(origImg, composite, safeAspect, false, false);
                String url = storageService.store(userId, encodeJpeg(composite), "jpg");
                notes.add("AI studio cutout applied via segmentation model (real product pixels preserved).");
                return new FallbackOutcome(url, "ai_cutout", "ai_cutout", true,
                        composite.getWidth(), composite.getHeight(), check, notes);
            }
        }

        LocalImagePipeline.StageDOutcome stageD = localPipeline.enhanceWithSafeCutout(origImg, safeBackdrop, safeAspect, targetLongEdge);
        ImageVerificationGate.VerificationResult check = verificationGate.verifyMasked(origImg, stageD.image(), safeAspect, false, false);
        String url = storageService.store(userId, encodeJpeg(stageD.image()), "jpg");
        notes.addAll(stageD.notes());
        String origin = "java_cutout".equals(stageD.method()) ? "ai_cutout" : "java_basic";
        return new FallbackOutcome(url, stageD.method(), origin, stageD.backgroundRemoved(),
                stageD.image().getWidth(), stageD.image().getHeight(), check, notes);
    }

    private record JudgeCallOutcome(JudgeVerdict verdict, boolean skipped) {}

    private JudgeCallOutcome runAiJudge(
            byte[] origBytes,
            String origMime,
            byte[] candBytes,
            String candMime,
            String mode,
            String peoplePolicy
    ) {
        if (!aiProperties.isConfigured() || chatClient == null) {
            return new JudgeCallOutcome(null, true);
        }
        String prompt = promptLoader.load("image-judge.txt", Map.of(
                "peoplePolicy", peoplePolicy,
                "imageStyle", mode
        ));
        String reqId = "jdg-" + UUID.randomUUID().toString().substring(0, 8);
        long callStart = System.currentTimeMillis();
        log.info(">>> [GEMINI CALL] requestId={} ts={} feature=image_judge model={} mode={}",
                reqId, Instant.now(), aiProperties.getVisionModel(), mode);
        try {
            String raw = chatClient.prompt()
                    .user(u -> u
                            .text(prompt)
                            .media(new Media(MimeTypeUtils.parseMimeType(origMime), new ByteArrayResource(origBytes)))
                            .media(new Media(MimeTypeUtils.parseMimeType(candMime), new ByteArrayResource(candBytes))))
                    .call()
                    .content();
            log.info("<<< [GEMINI RESPONSE] requestId={} ts={} feature=image_judge durationMs={} response={}",
                    reqId, Instant.now(), System.currentTimeMillis() - callStart, preview(raw));
            JsonNode n = parseJson(raw);
            JudgeVerdict v = new JudgeVerdict(
                    n.path("sameProduct").asBoolean(false),
                    n.path("sameShape").asBoolean(false),
                    n.path("samePattern").asBoolean(false),
                    n.path("sameColors").asBoolean(false),
                    n.path("productFullyVisible").asBoolean(false),
                    n.path("propsHidePattern").asBoolean(false),
                    n.path("addedTextOrLogoOrWatermark").asBoolean(false),
                    n.path("peopleShown").asBoolean(false),
                    n.path("looksPhotorealistic").asBoolean(false),
                    n.path("confidence").asDouble(0.0),
                    n.path("reason").asText("")
            );
            aiProperties.setLastCallStatus("200_ok");
            return new JudgeCallOutcome(v, false);
        } catch (Exception ex) {
            log.warn("<<< [GEMINI RESPONSE] requestId={} feature=image_judge skipped=true error={}",
                    reqId, ex.getClass().getSimpleName());
            return new JudgeCallOutcome(null, true);
        }
    }

    private record StageAInfo(
            String productType,
            String detectedCategory,
            List<String> colorNames,
            List<String> dominantColors,
            String patternDescription,
            String materialAppearance,
            String shapeDescription,
            String typicalUse,
            boolean isWearable,
            boolean hasOpening,
            boolean isSingleProduct,
            boolean productDetected,
            double confidence
    ) {}

    private StageAInfo understandProduct(byte[] imageBytes, String mimeType, BufferedImage origImg) {
        LocalImagePipeline.LocalMetrics local = localPipeline.analyze(origImg, "en");
        StageAInfo fallback = new StageAInfo(
                "handcrafted Indian artisan product",
                "other",
                List.of(),
                local.dominantColors(),
                "original handcrafted details and texture",
                "authentic handmade material",
                "exact silhouette from uploaded photo",
                "decorative or everyday artisan use",
                false,
                false,
                true,
                true,
                0.55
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
            log.info("<<< [GEMINI RESPONSE] requestId={} ts={} feature=stage_a_understand durationMs={} response={}",
                    reqId, Instant.now(), System.currentTimeMillis() - callStart, preview(raw));
            aiProperties.setLastCallStatus("200_ok");

            JsonNode node = parseJson(raw);
            String type = node.path("productType").asText("handcrafted Indian artisan product").trim();
            String cat = node.path("detectedCategory").asText("other").trim().toLowerCase(Locale.ROOT);
            List<String> colorNames = readStringList(node.path("colorNames"), List.of());
            List<String> colors = readStringList(node.path("dominantColors"), local.dominantColors());
            String pattern = node.path("patternDescription").asText("original handcrafted details").trim();
            String material = node.path("materialAppearance").asText("authentic handmade material").trim();
            String shape = node.path("shapeDescription").asText("exact silhouette from uploaded photo").trim();
            String typicalUse = node.path("typicalUse").asText("decorative or everyday artisan use").trim();
            boolean isWearable = node.path("isWearable").asBoolean(false);
            boolean hasOpening = node.path("hasOpening").asBoolean(false);
            boolean isSingle = node.path("isSingleProduct").asBoolean(true);
            boolean detected = node.path("productDetected").asBoolean(true);
            double conf = node.path("confidence").asDouble(0.8);
            return new StageAInfo(
                    type.isBlank() ? "handcrafted Indian artisan product" : type,
                    cat, colorNames, colors, pattern, material, shape, typicalUse,
                    isWearable, hasOpening, isSingle, detected, conf
            );
        } catch (Exception ex) {
            aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
            log.warn("<<< [GEMINI RESPONSE] requestId={} feature=stage_a_understand error={} (using local colors)",
                    reqId, ex.getClass().getSimpleName());
            return fallback;
        }
    }

    private ImageEnhanceResult buildResult(
            PrimaryImage primary,
            List<GalleryImage> gallery,
            String originalUrl,
            boolean sameProductVerified,
            DetectedProduct detected,
            VerificationDetails verification,
            List<String> warnings,
            List<String> notes,
            int width,
            int height,
            long durationMs,
            boolean backgroundRemoved,
            QualityMetrics quality
    ) {
        boolean colorOk = verification == null || verification.colorDistance() <= ImageVerificationGate.MAX_CIELAB_DELTA_E;
        return new ImageEnhanceResult(
                primary,
                gallery,
                originalUrl,
                sameProductVerified,
                detected,
                verification,
                warnings,
                notes,
                width,
                height,
                durationMs,
                primary.url(),
                primary.method(),
                backgroundRemoved,
                colorOk,
                quality
        );
    }

    private ImageEnhanceResult cacheAndReturn(String cacheKey, ImageEnhanceResult res) {
        responseCache.put(cacheKey, res);
        return res;
    }

    private String buildCacheKey(Long userId, byte[] imageBytes, String style, String backdrop, String aspect, int size) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(imageBytes);
            String raw = (userId == null ? "anon" : userId) + "|" + style + "|" + backdrop + "|" + aspect
                    + "|" + size + "|" + PROMPT_VERSION + "|" + aiProperties.isAllowModels()
                    + "|" + cloudflareImageService.isConfigured();
            md.update(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return "img-v3-" + HexFormat.of().formatHex(md.digest());
        } catch (Exception ex) {
            return responseCache.keyOf("img-v3", style + "|" + backdrop + "|" + aspect + "|" + imageBytes.length);
        }
    }

    private boolean hasCategoryMismatch(String userHint, String detectedCategory, double confidence) {
        if (userHint == null || userHint.isBlank() || detectedCategory == null || confidence < 0.65) {
            return false;
        }
        String hint = userHint.trim().toLowerCase(Locale.ROOT);
        String det = detectedCategory.trim().toLowerCase(Locale.ROOT);
        if ("other".equals(det) || "auto".equals(det)) return false;
        return !hint.equals(det);
    }

    private String formatColors(StageAInfo s) {
        if (!s.colorNames().isEmpty() && !s.dominantColors().isEmpty()) {
            return String.join(", ", s.colorNames()) + " (" + String.join(", ", s.dominantColors()) + ")";
        }
        if (!s.colorNames().isEmpty()) return String.join(", ", s.colorNames());
        if (!s.dominantColors().isEmpty()) return String.join(", ", s.dominantColors());
        return "original product colors";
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

    QuotaErrorInfo parseQuotaError(String rawBody, String fallbackModel) {
        if (rawBody == null || rawBody.isBlank()) {
            return new QuotaErrorInfo("RESOURCE_EXHAUSTED", List.of(), List.of(), fallbackModel, null, -1, false, false, false);
        }
        try {
            JsonNode err = objectMapper.readTree(rawBody).path("error");
            String status = err.path("status").asText("RESOURCE_EXHAUSTED");
            String msg = err.path("message").asText("").toLowerCase(Locale.ROOT);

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
            boolean dailyExhausted = quotaIds.stream().anyMatch(q -> q.toLowerCase(Locale.ROOT).contains("perday"))
                    || msg.contains("per day limit") || msg.contains("daily limit");
            boolean retryable = !zeroQuota && !dailyExhausted && (retryDelaySeconds < 0 || retryDelaySeconds <= 30);

            return new QuotaErrorInfo(status, metrics, quotaIds, model, retryDelay, retryDelaySeconds, zeroQuota, dailyExhausted, retryable);
        } catch (Exception ex) {
            return new QuotaErrorInfo("RESOURCE_EXHAUSTED", List.of(), List.of(), fallbackModel, null, -1, false, false, false);
        }
    }

    private long parseRetryDelaySeconds(String retryDelay) {
        if (retryDelay == null || retryDelay.isBlank()) return -1;
        String cleaned = retryDelay.trim().toLowerCase(Locale.ROOT).replace("s", "");
        try {
            return (long) Math.ceil(Double.parseDouble(cleaned));
        } catch (NumberFormatException ex) {
            return -1;
        }
    }

    private String backdropDescription(String backdrop) {
        if (backdrop == null) return "pure white (#FFFFFF)";
        return switch (backdrop.trim().toLowerCase(Locale.ROOT)) {
            case "stone" -> "soft warm grey stone (#E7E3DC)";
            case "linen" -> "warm cream linen (#F3EBDD)";
            case "ice" -> "pale ice blue (#EAF2FB)";
            default -> "pure white (#FFFFFF)";
        };
    }

    private String lightingLineFor(String category) {
        if (category == null) return "Use soft, even studio daylight.";
        return switch (category.trim().toLowerCase(Locale.ROOT)) {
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
        String l = lang.trim().toLowerCase(Locale.ROOT);
        return ("hi".equals(l) || "gu".equals(l) || "en".equals(l)) ? l : "en";
    }

    private String normalizeBackdrop(String b) {
        if (b == null) return "white";
        String v = b.trim().toLowerCase(Locale.ROOT);
        return ("stone".equals(v) || "linen".equals(v) || "ice".equals(v) || "white".equals(v)) ? v : "white";
    }

    private String normalizeAspect(String a) {
        if (a == null) return "1:1";
        String v = a.trim();
        return ("4:3".equals(v) || "4:5".equals(v) || "1:1".equals(v)) ? v : "1:1";
    }

    private String normalizeStyle(String style) {
        if (style == null) return "AUTO";
        String s = style.trim().toUpperCase(Locale.ROOT);
        return ("STUDIO".equals(s) || "LIFESTYLE".equals(s) || "AUTO".equals(s)) ? s : "AUTO";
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
