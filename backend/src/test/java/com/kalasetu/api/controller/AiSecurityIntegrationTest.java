package com.kalasetu.api.controller;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.config.AuthProperties;
import com.kalasetu.api.config.CorsConfig;
import com.kalasetu.api.config.SecurityConfig;
import com.kalasetu.api.dto.ai.CatalogResult;
import com.kalasetu.api.dto.ai.CatalogResult.LocalizedListing;
import com.kalasetu.api.exception.OtpRateLimitException;
import com.kalasetu.api.repository.AIJobRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.CustomUserDetailsService;
import com.kalasetu.api.security.JwtAuthenticationFilter;
import com.kalasetu.api.security.OAuth2AuthenticationFailureHandler;
import com.kalasetu.api.security.OAuth2AuthenticationSuccessHandler;
import com.kalasetu.api.security.OAuth2RoleCookieFilter;
import com.kalasetu.api.service.BuyerAiService;
import com.kalasetu.api.service.JwtService;
import com.kalasetu.api.service.PricingService;
import com.kalasetu.api.service.ai.AiJobLogger;
import com.kalasetu.api.service.ai.AiRateLimiter;
import com.kalasetu.api.service.ai.AiResponseCache;
import com.kalasetu.api.service.ai.AiTextService;
import com.kalasetu.api.service.ai.FileValidationService;
import com.kalasetu.api.service.ai.ImageEnhancementService;
import com.kalasetu.api.service.ai.PricingAiService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({AiController.class, AiHealthController.class})
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        com.kalasetu.api.service.ai.LocalImageStorageService.class,
        JwtAuthenticationFilter.class,
        OAuth2RoleCookieFilter.class
})
class AiSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private AIJobRepository aiJobRepository;
    @MockitoBean private PricingService pricingService;
    @MockitoBean private BuyerAiService buyerAiService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private AiTextService aiTextService;
    @MockitoBean private PricingAiService pricingAiService;
    @MockitoBean private ImageEnhancementService imageEnhancementService;
    @MockitoBean private AiRateLimiter aiRateLimiter;
    @MockitoBean private AiResponseCache aiResponseCache;
    @MockitoBean private AiJobLogger aiJobLogger;
    @MockitoBean private FileValidationService fileValidationService;
    @MockitoBean private JwtService jwtService;
    @MockitoBean private CustomUserDetailsService userDetailsService;
    @MockitoBean private OAuth2AuthenticationSuccessHandler oAuth2SuccessHandler;
    @MockitoBean private OAuth2AuthenticationFailureHandler oAuth2FailureHandler;

    @Test
    void unauthenticatedRequestsGet401() throws Exception {
        mockMvc.perform(get("/api/ai/health"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/ai/catalog")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"transcript\":\"blue pottery vase\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "BUYER")
    void buyerGets403OnSellerAiEndpoints() throws Exception {
        mockMvc.perform(get("/api/ai/health"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/ai/catalog")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"transcript\":\"blue pottery vase\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/ai/pricing")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"pottery\",\"rawMaterialCost\":100,\"laborHours\":2,\"hourlyLaborRate\":50}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "SELLER")
    void sellerGetsHealthWithoutExposingApiKey() throws Exception {
        mockMvc.perform(get("/api/ai/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.configured").value(false))
                .andExpect(jsonPath("$.apiKey").doesNotExist())
                .andExpect(jsonPath("$.textModel").exists());
    }

    @Test
    @WithMockUser(roles = "SELLER")
    void catalogReturnsFallbackStatus200WithDataOrigin() throws Exception {
        CatalogResult fallback = new CatalogResult(
                new LocalizedListing("Pottery Vase", "Short", "Long", List.of("a", "b", "c"), List.of("t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8")),
                new LocalizedListing("मिट्टी का फूलदान", "संक्षिप्त", "विवरण", List.of("क", "ख", "ग"), List.of("t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8")),
                List.of("clay"), "unverified", "pottery", "unverified", "Wipe dry",
                "6913 (suggested, please verify)", "Pottery (suggested, please verify)", 7, "fallback_simulated"
        );
        when(aiResponseCache.keyOf(any(), any())).thenReturn("k1");
        when(aiResponseCache.get("k1", CatalogResult.class)).thenReturn(Optional.empty());
        when(aiTextService.generateCatalog(any())).thenReturn(fallback);
        when(aiJobLogger.logFallback(any(), any(), any(Long.class), any())).thenReturn("job-test");

        mockMvc.perform(post("/api/ai/catalog")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"transcript\":\"blue pottery vase\",\"category\":\"pottery\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataOrigin").value("fallback_simulated"))
                .andExpect(jsonPath("$.catalog.en.title").value("Pottery Vase"));
    }

    @Test
    @WithMockUser(roles = "SELLER")
    void rateLimitReturns429WithRetryAfter() throws Exception {
        doThrow(new OtpRateLimitException("Rate limit exceeded", 120))
                .when(aiRateLimiter).checkAndConsume(any(), any());

        mockMvc.perform(post("/api/ai/catalog")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"transcript\":\"blue pottery vase\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "120"));
    }

    @Test
    @WithMockUser(roles = "SELLER")
    void invalidImageUploadReturns400() throws Exception {
        when(fileValidationService.validateAndSanitizeImage(any(org.springframework.web.multipart.MultipartFile.class)))
                .thenThrow(new com.kalasetu.api.exception.BadRequestException("Only JPEG, PNG, and WEBP images are supported."));

        MockMultipartFile fake = new MockMultipartFile("image", "bad.txt", "text/plain", "not an image".getBytes());
        mockMvc.perform(multipart("/api/ai/enhance-image").file(fake))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only JPEG, PNG, and WEBP images are supported."));
    }
}
