package com.kalasetu.api.dto.ai;

/**
 * Response returned by POST /api/ai/transcribe.
 */
public record TranscribeResult(
        String transcript,
        String detectedLanguage,
        Double confidence,
        String dataOrigin,
        String message
) {
}
