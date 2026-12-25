package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.ai.chat.client.ChatClient;

import static org.assertj.core.api.Assertions.assertThat;

class GeminiQuotaParserTest {

    private final GeminiImageEnhancementService service = new GeminiImageEnhancementService(
            new AiProperties(),
            new CloudflareImageService(new com.kalasetu.api.config.CloudflareProperties(), new ObjectMapper()),
            new Tier2BgRemovalClient(new AiProperties()),
            new LocalImagePipeline(),
            new ImageVerificationGate(),
            new LocalImageStorageService(new AiProperties()),
            new PromptLoader(),
            new SceneRecipeLoader(new ObjectMapper()),
            new AiResponseCache(),
            new ObjectMapper(),
            new StaticListableBeanFactory().getBeanProvider(ChatClient.Builder.class)
    );

    @Test
    void detectsZeroQuotaAndDailyExhaustionAndDisablesRetry() {
        String real429 = """
                {
                  "error": {
                    "code": 429,
                    "message": "Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-2.5-flash-preview-image",
                    "status": "RESOURCE_EXHAUSTED",
                    "details": [
                      {
                        "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                        "violations": [
                          {
                            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",
                            "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
                            "quotaDimensions": { "model": "gemini-2.5-flash-preview-image", "location": "global" }
                          }
                        ]
                      },
                      {
                        "@type": "type.googleapis.com/google.rpc.RetryInfo",
                        "retryDelay": "51468s"
                      }
                    ]
                  }
                }
                """;

        GeminiImageEnhancementService.QuotaErrorInfo info = service.parseQuotaError(real429, "gemini-2.5-flash-image");
        assertThat(info.status()).isEqualTo("RESOURCE_EXHAUSTED");
        assertThat(info.model()).isEqualTo("gemini-2.5-flash-preview-image");
        assertThat(info.retryDelay()).isEqualTo("51468s");
        assertThat(info.zeroQuota()).isTrue();
        assertThat(info.dailyExhausted()).isTrue();
        assertThat(info.retryable()).isFalse();
        assertThat(info.quotaMetrics()).contains("generativelanguage.googleapis.com/generate_content_free_tier_requests");
    }

    @Test
    void marksShortTemporaryRateLimitAsRetryable() {
        String temp429 = """
                {
                  "error": {
                    "code": 429,
                    "message": "Rate limit exceeded, please retry.",
                    "status": "RESOURCE_EXHAUSTED",
                    "details": [
                      {
                        "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                        "violations": [
                          {
                            "quotaMetric": "generativelanguage.googleapis.com/generate_content_requests",
                            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel",
                            "quotaDimensions": { "model": "gemini-2.5-flash-image" }
                          }
                        ]
                      },
                      {
                        "@type": "type.googleapis.com/google.rpc.RetryInfo",
                        "retryDelay": "2s"
                      }
                    ]
                  }
                }
                """;

        GeminiImageEnhancementService.QuotaErrorInfo info = service.parseQuotaError(temp429, "gemini-2.5-flash-image");
        assertThat(info.zeroQuota()).isFalse();
        assertThat(info.dailyExhausted()).isFalse();
        assertThat(info.retryable()).isTrue();
        assertThat(info.retryDelaySeconds()).isEqualTo(2L);
    }

    @Test
    void handlesMalformedErrorBodySafely() {
        GeminiImageEnhancementService.QuotaErrorInfo info = service.parseQuotaError("not json", "gemini-2.5-flash-image");
        assertThat(info.status()).isEqualTo("RESOURCE_EXHAUSTED");
        assertThat(info.retryable()).isFalse();
    }
}
