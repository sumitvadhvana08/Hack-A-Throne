package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.dto.ai.ImageAnalysisResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.content.Media;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;
import org.springframework.web.client.RestClient;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * Strategy-based image enhancement:
 * - Analysis: always runs fast local Java pre-check, refined by Gemini vision when configured.
 * - Enhance Strategy 1: Gemini Developer API image-editing model (if configured) with color accuracy post-check.
 * - Enhance Strategy 2: pure Java2D studio enhancement (auto-exposure, gentle white balance, backdrop framing).
 */
@Slf4j
@Service
public class GeminiImageEnhancementService implements ImageEnhancementService {

    private final AiProperties aiProperties;
    private final LocalImagePipeline localPipeline;
    private final ImageStorageService storageService;
    private final PromptLoader promptLoader;
    private final ObjectMapper objectMapper;
    private final ChatClient chatClient;
    private final RestClient restClient;

    public GeminiImageEnhancementService(
            AiProperties aiProperties,
            LocalImagePipeline localPipeline,
            ImageStorageService storageService,
            PromptLoader promptLoader,
            ObjectMapper objectMapper,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider
    ) {
        this.aiProperties = aiProperties;
        this.localPipeline = localPipeline;
        this.storageService = storageService;
        this.promptLoader = promptLoader;
        this.objectMapper = objectMapper;
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        this.chatClient = builder != null ? builder.build() : null;
        this.restClient = RestClient.builder().build();
    }

    @Override
    public ImageAnalysisResult analyzeImage(byte[] imageBytes, String mimeType, String categoryHint, String language) {
        String lang = normalizeLang(language);
        String cat = categoryHint == null || categoryHint.isBlank() ? "handicraft" : categoryHint.trim();

        BufferedImage decoded = decode(imageBytes);
        LocalImagePipeline.LocalMetrics local = decoded != null
                ? localPipeline.analyze(decoded, lang)
                : new LocalImagePipeline.LocalMetrics(70, 70, 70, false, List.of(), List.of(), List.of("Ensure bright daylight and steady framing."));

        if (!aiProperties.isConfigured() || chatClient == null) {
            return new ImageAnalysisResult(
                    local.qualityScore(),
                    local.lightingScore(),
                    local.blurScore(),
                    local.backgroundCluttered(),
                    true,
                    cat,
                    local.dominantColors(),
                    local.issues(),
                    local.tips(),
                    "white",
                    "local_precheck"
            );
        }

        String prompt = promptLoader.load("image_analyze.txt", Map.of(
                "language", lang,
                "categoryHint", cat
        ));

        try {
            String raw = chatClient.prompt()
                    .user(u -> u
                            .text(prompt)
                            .media(new Media(MimeTypeUtils.parseMimeType(mimeType), new ByteArrayResource(imageBytes))))
                    .call()
                    .content();

            JsonNode node = parseJson(raw);
            List<String> issues = readStringList(node.path("issues"), local.issues());
            List<String> tips = readStringList(node.path("userTips"), local.tips());

            return new ImageAnalysisResult(
                    clampInt(node.path("qualityScore").asInt(local.qualityScore()), 0, 100),
                    clampInt(node.path("lightingScore").asInt(local.lightingScore()), 0, 100),
                    clampInt(node.path("blurScore").asInt(local.blurScore()), 0, 100),
                    node.path("backgroundCluttered").asBoolean(local.backgroundCluttered()),
                    node.path("productDetected").asBoolean(true),
                    node.path("detectedCategory").asText(cat),
                    local.dominantColors(),
                    issues,
                    tips,
                    normalizeBackdrop(node.path("recommendedBackdrop").asText("white")),
                    "gemini"
            );
        } catch (Exception ex) {
            log.warn("Gemini image analysis failed, using local pre-check: {}", ex.getClass().getSimpleName());
            return new ImageAnalysisResult(
                    local.qualityScore(),
                    local.lightingScore(),
                    local.blurScore(),
                    local.backgroundCluttered(),
                    true,
                    cat,
                    local.dominantColors(),
                    local.issues(),
                    local.tips(),
                    "white",
                    "local_precheck"
            );
        }
    }

    @Override
    public ImageEnhanceResult enhanceImage(
            Long userId,
            byte[] imageBytes,
            String mimeType,
            String backdrop,
            String aspectRatio,
            int outputSize
    ) {
        String safeBackdrop = normalizeBackdrop(backdrop);
        String safeAspect = normalizeAspect(aspectRatio);
        int safeSize = Math.max(512, Math.min(1600, outputSize));
        String origExt = "image/png".equals(mimeType) ? "png" : "jpg";
        String originalUrl = storageService.store(userId, imageBytes, origExt);

        BufferedImage origImg = decode(imageBytes);
        List<String> notes = new ArrayList<>();

        // Strategy 1: Gemini Developer API image editing
        if (aiProperties.isConfigured()) {
            GeminiEditOutcome outcome = tryGeminiImageEdit(imageBytes, mimeType, safeBackdrop, safeAspect);
            if (outcome.bytes() != null) {
                BufferedImage aiImg = decode(outcome.bytes());
                if (aiImg != null && (origImg == null || localPipeline.checkColorAccuracy(origImg, aiImg))) {
                    String enhancedUrl = storageService.store(userId, outcome.bytes(), "png");
                    notes.add("Market-ready studio image generated by Gemini AI.");
                    return new ImageEnhanceResult(
                            enhancedUrl,
                            originalUrl,
                            "gemini_image",
                            true,
                            true,
                            aiImg.getWidth(),
                            aiImg.getHeight(),
                            notes
                    );
                } else if (aiImg != null) {
                    notes.add("Gemini edit shifted product colors beyond threshold; applied safe basic enhancement instead.");
                }
            } else if (outcome.errorNote() != null) {
                notes.add(outcome.errorNote());
            }
        }

        // Strategy 2: Pure Java2D studio enhancement fallback
        if (origImg == null) {
            return new ImageEnhanceResult(
                    originalUrl,
                    originalUrl,
                    "java_basic",
                    false,
                    true,
                    0,
                    0,
                    List.of("Basic enhancement skipped because image decoder could not read this format.")
            );
        }

        BufferedImage enhanced = localPipeline.enhanceBasic(origImg, safeBackdrop, safeAspect, safeSize);
        boolean colorOk = localPipeline.checkColorAccuracy(origImg, enhanced);
        byte[] enhancedBytes = encodeJpeg(enhanced);
        String enhancedUrl = storageService.store(userId, enhancedBytes, "jpg");

        notes.add("Basic enhancement applied (auto-exposure, gentle white balance, clean studio framing).");
        if (!colorOk) {
            notes.add("Compare colors with the real product before publishing.");
        }

        return new ImageEnhanceResult(
                enhancedUrl,
                originalUrl,
                "java_basic",
                false,
                colorOk,
                enhanced.getWidth(),
                enhanced.getHeight(),
                notes
        );
    }

    private record GeminiEditOutcome(byte[] bytes, String errorNote) {}

    private GeminiEditOutcome tryGeminiImageEdit(byte[] imageBytes, String mimeType, String backdrop, String aspectRatio) {
        try {
            String prompt = promptLoader.load("image_enhance.txt", Map.of(
                    "backdrop", backdrop,
                    "aspectRatio", aspectRatio
            ));
            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + aiProperties.getImageModel() + ":generateContent?key=" + aiProperties.getApiKey().trim();

            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of(
                            "parts", List.of(
                                    Map.of("text", prompt),
                                    Map.of("inline_data", Map.of(
                                            "mime_type", mimeType,
                                            "data", Base64.getEncoder().encodeToString(imageBytes)
                                    ))
                            )
                    )),
                    "generationConfig", Map.of("responseModalities", List.of("TEXT", "IMAGE"))
            );

            String responseJson = restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            if (responseJson == null || responseJson.isBlank()) {
                return new GeminiEditOutcome(null, "Gemini returned an empty response.");
            }
            JsonNode root = objectMapper.readTree(responseJson);
            JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
            if (parts.isArray()) {
                for (JsonNode part : parts) {
                    JsonNode inline = part.has("inlineData") ? part.path("inlineData") : part.path("inline_data");
                    if (inline != null && inline.has("data")) {
                        return new GeminiEditOutcome(Base64.getDecoder().decode(inline.path("data").asText()), null);
                    }
                }
            }
            log.warn("Gemini image response contained no inline image data for model={}", aiProperties.getImageModel());
            return new GeminiEditOutcome(null, "Gemini model did not return an image; check GEMINI_IMAGE_MODEL.");
        } catch (org.springframework.web.client.RestClientResponseException ex) {
            int code = ex.getStatusCode().value();
            String safeBody = ex.getResponseBodyAsString();
            if (safeBody != null && safeBody.length() > 280) {
                safeBody = safeBody.substring(0, 280);
            }
            // Ensure API key is never logged even if echoed in an error body
            if (aiProperties.getApiKey() != null && !aiProperties.getApiKey().isBlank() && safeBody != null) {
                safeBody = safeBody.replace(aiProperties.getApiKey().trim(), "[REDACTED]");
            }
            log.warn("Gemini image edit HTTP {} for model={}: {}", code, aiProperties.getImageModel(), safeBody);
            String userHint = switch (code) {
                case 400 -> "Gemini rejected the image edit request (HTTP 400).";
                case 401, 403 -> "Gemini API key invalid or missing permission (HTTP " + code + ").";
                case 404 -> "Gemini image model '" + aiProperties.getImageModel() + "' not found (HTTP 404).";
                case 429 -> "Gemini quota exceeded or billing required for image generation (HTTP 429).";
                default -> "Gemini image generation failed (HTTP " + code + ").";
            };
            return new GeminiEditOutcome(null, userHint);
        } catch (Exception ex) {
            log.warn("Gemini image edit strategy unavailable for model={}: {}", aiProperties.getImageModel(), ex.getMessage());
            return new GeminiEditOutcome(null, "Gemini image edit timed out or failed; applied basic enhancement.");
        }
    }

    private BufferedImage decode(byte[] bytes) {
        try {
            return ImageIO.read(new ByteArrayInputStream(bytes));
        } catch (Exception ex) {
            return null;
        }
    }

    private byte[] encodeJpeg(BufferedImage img) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(img, "jpg", baos);
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to encode enhanced image.", ex);
        }
    }

    private JsonNode parseJson(String raw) throws Exception {
        String s = raw == null ? "" : raw.trim();
        if (s.startsWith("```")) {
            int nl = s.indexOf('\n');
            if (nl > 0) s = s.substring(nl + 1);
            if (s.endsWith("```")) s = s.substring(0, s.length() - 3);
        }
        return objectMapper.readTree(s.trim());
    }

    private List<String> readStringList(JsonNode node, List<String> fallback) {
        if (node == null || !node.isArray() || node.isEmpty()) return fallback;
        List<String> out = new ArrayList<>();
        for (JsonNode n : node) {
            String s = n.asText("").trim();
            if (!s.isBlank()) out.add(s);
        }
        return out.isEmpty() ? fallback : out;
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "en";
        String l = lang.trim().toLowerCase();
        return ("hi".equals(l) || "gu".equals(l) || "en".equals(l)) ? l : "en";
    }

    private String normalizeBackdrop(String b) {
        if (b == null) return "white";
        String v = b.trim().toLowerCase();
        return ("stone".equals(v) || "linen".equals(v) || "ice".equals(v) || "white".equals(v)) ? v : "white";
    }

    private String normalizeAspect(String a) {
        if (a == null) return "1:1";
        String v = a.trim();
        return ("4:3".equals(v) || "4:5".equals(v) || "1:1".equals(v)) ? v : "1:1";
    }

    private int clampInt(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }
}
