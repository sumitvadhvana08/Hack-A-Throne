package com.kalasetu.api.dto.ai;

import java.util.List;

/**
 * Response returned by POST /api/ai/enhance-image.
 * Includes the v3 primary/gallery images, honest imageOrigin/aiGeneratedScene metadata,
 * masked verification + AI judge scores, and legacy top-level fields for smooth Phase 2 rollout.
 */
public record ImageEnhanceResult(
        PrimaryImage primaryImage,
        List<GalleryImage> galleryImages,
        String originalImageUrl,
        boolean sameProductVerified,
        DetectedProduct detectedProduct,
        VerificationDetails verification,
        List<String> warnings,
        List<String> notes,
        int width,
        int height,
        long durationMs,
        // Backwards-compatible top-level mirrors (derived from primaryImage)
        String enhancedImageUrl,
        String method,
        boolean backgroundRemoved,
        boolean colorAccuracyOk,
        QualityMetrics quality
) {
    public record PrimaryImage(
            String url,
            String method,
            String style,
            boolean aiGeneratedScene,
            String imageOrigin
    ) {}

    public record GalleryImage(
            String url,
            String method,
            String style,
            boolean aiGeneratedScene,
            String imageOrigin
    ) {}

    public record DetectedProduct(
            String type,
            String category,
            double confidence
    ) {}

    public record JudgeVerdict(
            boolean sameProduct,
            boolean sameShape,
            boolean samePattern,
            boolean sameColors,
            boolean productFullyVisible,
            boolean propsHidePattern,
            boolean addedTextOrLogoOrWatermark,
            boolean peopleShown,
            boolean looksPhotorealistic,
            double confidence,
            String reason
    ) {}

    public record VerificationDetails(
            double colorDistance,
            double silhouetteIoU,
            int hashDistance,
            boolean aspectOk,
            boolean passed,
            JudgeVerdict judge,
            boolean judgeSkipped,
            String reason
    ) {}

    public record QualityMetrics(
            int sharpness,
            int edgeScore,
            int centeringScore
    ) {}
}
