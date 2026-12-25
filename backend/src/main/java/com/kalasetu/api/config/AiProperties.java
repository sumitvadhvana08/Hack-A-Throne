package com.kalasetu.api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties for Spring AI / Google Gemini Developer API integration.
 * Never log or serialize apiKey to API responses.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "kalasetu.ai")
public class AiProperties {

    private String apiKey = "";
    private String textModel = "gemini-3.5-flash-lite";
    private String visionModel = "gemini-3.5-flash-lite";
    private String imageModel = "gemini-2.5-flash-image";
    private int timeoutSeconds = 30;
    private int maxRetries = 1;
    private int rateLimitPerHour = 20;
    private String uploadDir = "uploads";
    private String bgRemovalUrl = "";
    private boolean allowModels = false;
    private String peoplePolicy = "No people. Show the product alone.";
    private int imageOutputLongEdge = 1600;
    private int imageCandidates = 2;
    private volatile String lastCallStatus = "not_called";

    public String effectivePeoplePolicy(boolean wearableAndAllowedByRecipe) {
        if (allowModels && wearableAndAllowedByRecipe) {
            return "A model may be shown only if the product is wearable; faces should be natural and not the focus; the product must stay the hero.";
        }
        return (peoplePolicy == null || peoplePolicy.isBlank())
                ? "No people. Show the product alone."
                : peoplePolicy.trim();
    }

    public boolean isConfigured() {
        return apiKey != null
                && !apiKey.isBlank()
                && !"unconfigured".equalsIgnoreCase(apiKey.trim());
    }
}
