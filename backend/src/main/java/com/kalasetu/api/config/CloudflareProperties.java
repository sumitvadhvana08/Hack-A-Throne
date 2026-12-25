package com.kalasetu.api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties for Cloudflare Workers AI (FLUX.2 Klein 9B image editing).
 * Never log or expose apiToken or accountId in API responses.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "cloudflare")
public class CloudflareProperties {

    private String accountId = "";
    private String apiToken = "";
    private String model = "@cf/black-forest-labs/flux-2-klein-9b";
    private int steps = 4;

    public boolean isConfigured() {
        return accountId != null && !accountId.isBlank()
                && apiToken != null && !apiToken.isBlank();
    }
}
