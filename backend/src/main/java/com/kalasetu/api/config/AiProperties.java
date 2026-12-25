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
    private volatile String lastCallStatus = "not_called";

    public boolean isConfigured() {
        return apiKey != null
                && !apiKey.isBlank()
                && !"unconfigured".equalsIgnoreCase(apiKey.trim());
    }
}
