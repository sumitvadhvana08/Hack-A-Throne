package com.kalasetu.api.dto.ai;

import java.util.List;

/**
 * Response returned by POST /api/ai/enhance-image.
 */
public record ImageEnhanceResult(
        String enhancedImageUrl,
        String originalImageUrl,
        String method,
        boolean backgroundRemoved,
        boolean colorAccuracyOk,
        int width,
        int height,
        List<String> notes
) {
}
