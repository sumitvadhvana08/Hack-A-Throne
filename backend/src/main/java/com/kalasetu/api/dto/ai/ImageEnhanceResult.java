package com.kalasetu.api.dto.ai;

import java.util.List;

/**
 * Response returned by POST /api/ai/enhance-image.
 * Includes verification and studio quality metadata.
 */
public record ImageEnhanceResult(
        String enhancedImageUrl,
        String originalImageUrl,
        String method,
        boolean backgroundRemoved,
        boolean colorAccuracyOk,
        boolean sameProductVerified,
        DetectedProduct detectedProduct,
        QualityMetrics quality,
        List<String> warnings,
        int width,
        int height,
        long durationMs,
        List<String> notes
) {
    public record DetectedProduct(
            String type,
            String category,
            double confidence
    ) {}

    public record QualityMetrics(
            int sharpness,
            int edgeScore,
            int centeringScore
    ) {}
}
