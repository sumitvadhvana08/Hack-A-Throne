package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.ImageAnalysisResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;

/**
 * Strategy-based product image analysis and studio/lifestyle enhancement service.
 */
public interface ImageEnhancementService {

    ImageAnalysisResult analyzeImage(byte[] imageBytes, String mimeType, String categoryHint, String language);

    default ImageEnhanceResult enhanceImage(Long userId, byte[] imageBytes, String mimeType, String backdrop, String aspectRatio, int outputSize) {
        return enhanceImage(userId, imageBytes, mimeType, backdrop, aspectRatio, outputSize, "AUTO", null);
    }

    ImageEnhanceResult enhanceImage(
            Long userId,
            byte[] imageBytes,
            String mimeType,
            String backdrop,
            String aspectRatio,
            int outputSize,
            String imageStyle,
            String categoryHint
    );
}
