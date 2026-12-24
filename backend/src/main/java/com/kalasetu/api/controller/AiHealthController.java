package com.kalasetu.api.controller;

import com.kalasetu.api.config.AiProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Reports whether Gemini AI is configured and which model IDs are active.
 * Restricted to SELLER and ADMIN; never exposes the API key.
 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiHealthController {

    private final AiProperties aiProperties;

    @GetMapping("/health")
    @PreAuthorize("hasAnyRole('SELLER', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "configured", aiProperties.isConfigured(),
                "textModel", aiProperties.getTextModel(),
                "visionModel", aiProperties.getVisionModel(),
                "imageModel", aiProperties.getImageModel()
        ));
    }
}
