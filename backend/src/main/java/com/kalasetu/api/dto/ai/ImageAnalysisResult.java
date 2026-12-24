package com.kalasetu.api.dto.ai;

import java.util.List;

/**
 * Response returned by POST /api/ai/analyze-image.
 */
public record ImageAnalysisResult(
        int qualityScore,
        int lightingScore,
        int blurScore,
        boolean backgroundCluttered,
        boolean productDetected,
        String detectedCategory,
        List<String> dominantColors,
        List<String> issues,
        List<String> userTips,
        String recommendedBackdrop,
        String dataOrigin
) {
}
