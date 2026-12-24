package com.kalasetu.api.dto.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for POST /api/ai/catalog.
 */
public record CatalogRequest(
        @NotBlank(message = "Transcript or product notes are required.")
        @Size(max = 4000, message = "Transcript must be at most 4000 characters.")
        String transcript,

        @Size(max = 10, message = "Invalid sourceLanguage.")
        String sourceLanguage,

        @Size(max = 60, message = "Invalid category.")
        String category,

        String imageBase64,

        @Size(max = 512, message = "Image URL is too long.")
        String imageUrl,

        @Size(max = 1000, message = "Extra notes must be at most 1000 characters.")
        String extraNotes
) {
}
