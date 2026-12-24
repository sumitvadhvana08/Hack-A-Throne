package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.CatalogRequest;
import com.kalasetu.api.dto.ai.CatalogResult;
import com.kalasetu.api.dto.ai.TranscribeResult;

/**
 * Abstraction for Gemini-backed speech transcription and multilingual catalog generation.
 */
public interface AiTextService {

    TranscribeResult transcribe(byte[] audioBytes, String mimeType, String sourceLanguage);

    CatalogResult generateCatalog(CatalogRequest request);
}
