package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.ImageAnalysisResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;

/**
 * Strategy-based product image analysis and studio enhancement service.
 */
public interface ImageEnhancementService {

    ImageAnalysisResult analyzeImage(byte[] imageBytes, String mimeType, String categoryHint, String language);

    ImageEnhanceResult enhanceImage(Long userId, byte[] imageBytes, String mimeType, String backdrop, String aspectRatio, int outputSize);
}
