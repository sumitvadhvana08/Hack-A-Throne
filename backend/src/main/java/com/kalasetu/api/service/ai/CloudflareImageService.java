package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.CloudflareProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

/**
 * Calls Cloudflare Workers AI for studio product photo editing:
 * - FLUX.2 models (flux-2-klein-9b, flux-2-klein-4b, flux-2-dev): TRUE image-to-image
 *   editing via multipart/form-data with input_image_0 (real uploaded photo!).
 * - Legacy FLUX.1 models: JSON text-to-image fallback.
 * Never logs API tokens, account IDs, or raw image bytes.
 */
@Slf4j
@Service
public class CloudflareImageService {

    private static final int FLUX2_MAX_INPUT_DIM = 508;
    private static final int MAX_TRANSIENT_RETRIES = 2;
    private static final long MAX_RETRY_SLEEP_MS = 10_000L;

    private final CloudflareProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public CloudflareImageService(CloudflareProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder().build();
    }

    public record GenerationResult(byte[] imageBytes, String extension, String errorNote) {
        public boolean isSuccess() {
            return imageBytes != null && imageBytes.length > 0;
        }
    }

    public boolean isConfigured() {
        return properties.isConfigured();
    }

    public boolean isImageToImageModel() {
        String m = properties.getModel();
        return m != null && m.toLowerCase().contains("flux-2");
    }

    /**
     * Primary identity-preserving path: sends the ORIGINAL uploaded product photo
     * as input_image_0 via multipart/form-data to Cloudflare FLUX.2.
     */
    public GenerationResult editImage(byte[] originalImageBytes, String mimeType, String prompt, int width, int height) {
        if (!properties.isConfigured()) {
            return new GenerationResult(null, null,
                    "Cloudflare Workers AI is not configured (set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in backend/.env).");
        }
        if (!isImageToImageModel() || originalImageBytes == null || originalImageBytes.length == 0) {
            return generateImage(prompt);
        }

        String safePrompt = prompt == null ? "" : prompt.trim();
        byte[] refBytes = downscaleForFlux2(originalImageBytes);
        int outW = clampOutputDim(width);
        int outH = clampOutputDim(height);

        String url = "https://api.cloudflare.com/client/v4/accounts/"
                + properties.getAccountId().trim()
                + "/ai/run/" + properties.getModel().trim();

        String reqId = "cf2-" + UUID.randomUUID().toString().substring(0, 8);
        long start = System.currentTimeMillis();
        log.info(">>> [CLOUDFLARE FLUX.2 EDIT] requestId={} ts={} model={} refBytes={} out={}x{} promptLen={}",
                reqId, Instant.now(), properties.getModel(), refBytes.length, outW, outH, safePrompt.length());

        // Attempt full prompt first so IDENTITY LOCK at the end is never silently truncated.
        // On HTTP 429/503, retry up to MAX_TRANSIENT_RETRIES honoring Retry-After.
        // On HTTP 400 prompt-length rejection, retry once with a compact version keeping FACTS + LOCK.
        boolean compactTried = false;
        String currentPrompt = safePrompt;
        for (int attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
            MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
            form.add("prompt", currentPrompt);
            form.add("input_image_0", new ByteArrayResource(refBytes) {
                @Override
                public String getFilename() {
                    return "input_product.jpg";
                }
            });
            form.add("width", String.valueOf(outW));
            form.add("height", String.valueOf(outH));

            try {
                var response = restClient.post()
                        .uri(url)
                        .header("Authorization", "Bearer " + properties.getApiToken().trim())
                        .contentType(MediaType.MULTIPART_FORM_DATA)
                        .body(form)
                        .retrieve()
                        .toEntity(byte[].class);

                long ms = System.currentTimeMillis() - start;
                byte[] rawBytes = response.getBody();
                MediaType ct = response.getHeaders().getContentType();

                if (rawBytes == null || rawBytes.length == 0) {
                    log.warn("<<< [CLOUDFLARE FLUX.2 RESPONSE] requestId={} status=empty durationMs={}", reqId, ms);
                    return new GenerationResult(null, null, "Cloudflare FLUX.2 returned an empty response.");
                }
                if (ct != null && "image".equalsIgnoreCase(ct.getType())) {
                    String ext = "png".equalsIgnoreCase(ct.getSubtype()) ? "png" : "jpg";
                    log.info("<<< [CLOUDFLARE FLUX.2 RESPONSE] requestId={} status=200 contentType={} bytes={} durationMs={} attempt={}",
                            reqId, ct, rawBytes.length, ms, attempt);
                    return new GenerationResult(rawBytes, ext, null);
                }
                return parseJsonResponse(reqId, ms, rawBytes);
            } catch (RestClientResponseException ex) {
                int status = ex.getStatusCode().value();
                String bodyLower = ex.getResponseBodyAsString() == null ? "" : ex.getResponseBodyAsString().toLowerCase();
                if (status == 400 && !compactTried && currentPrompt.length() > 1900
                        && (bodyLower.contains("prompt") || bodyLower.contains("length") || bodyLower.contains("max"))) {
                    compactTried = true;
                    currentPrompt = compactPreservingLock(currentPrompt, 1900);
                    log.warn("<<< [CLOUDFLARE FLUX.2] requestId={} promptLen={} rejected with 400; retrying compact={} preserving IDENTITY LOCK",
                            reqId, safePrompt.length(), currentPrompt.length());
                    continue;
                }
                if ((status == 429 || status == 503) && attempt < MAX_TRANSIENT_RETRIES) {
                    long sleepMs = computeRetrySleepMs(ex, attempt);
                    log.warn("<<< [CLOUDFLARE FLUX.2] requestId={} httpStatus={} attempt={} retrying in {}ms",
                            reqId, status, attempt, sleepMs);
                    sleepQuietly(sleepMs);
                    continue;
                }
                return handleHttpError(reqId, start, ex);
            } catch (Exception ex) {
                long ms = System.currentTimeMillis() - start;
                log.warn("<<< [CLOUDFLARE FLUX.2 ERROR] requestId={} error={} durationMs={}",
                        reqId, ex.getClass().getSimpleName(), ms);
                return new GenerationResult(null, null,
                        "Cloudflare FLUX.2 request timed out or failed. Basic enhancement was applied instead.");
            }
        }
        return new GenerationResult(null, null, "Cloudflare FLUX.2 request exceeded retry limit.");
    }

    String compactPreservingLock(String fullPrompt, int maxLen) {
        int factsIdx = fullPrompt.indexOf("PRODUCT FACTS");
        if (factsIdx > 0) {
            String tail = fullPrompt.substring(factsIdx);
            if (tail.length() <= maxLen) {
                String head = "Reimagine ONLY the scene as a world-class commercial e-commerce photograph while keeping the exact product from input_image_0 completely unchanged.\n\n";
                if (head.length() + tail.length() <= maxLen) {
                    return head + tail;
                }
                return tail;
            }
            return tail.substring(0, maxLen);
        }
        return fullPrompt.length() <= maxLen ? fullPrompt : fullPrompt.substring(fullPrompt.length() - maxLen);
    }

    private long computeRetrySleepMs(RestClientResponseException ex, int attempt) {
        String ra = ex.getResponseHeaders() != null ? ex.getResponseHeaders().getFirst("Retry-After") : null;
        if (ra != null && !ra.isBlank()) {
            try {
                long secs = Long.parseLong(ra.trim());
                return Math.min(MAX_RETRY_SLEEP_MS, Math.max(500L, secs * 1000L));
            } catch (NumberFormatException ignored) {
                // fall back to exponential backoff
            }
        }
        return Math.min(MAX_RETRY_SLEEP_MS, 1500L * (1L << attempt));
    }

    private void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    public GenerationResult generateImage(String prompt) {
        if (!properties.isConfigured()) {
            return new GenerationResult(null, null,
                    "Cloudflare Workers AI is not configured (set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in backend/.env). Basic enhancement was applied instead.");
        }

        String safePrompt = prompt == null ? "" : prompt.trim();
        if (safePrompt.length() > 2048) {
            safePrompt = safePrompt.substring(0, 2048);
        }
        int steps = Math.max(1, Math.min(8, properties.getSteps()));

        String url = "https://api.cloudflare.com/client/v4/accounts/"
                + properties.getAccountId().trim()
                + "/ai/run/" + properties.getModel().trim();

        Map<String, Object> body = Map.of(
                "prompt", safePrompt,
                "steps", steps
        );

        String reqId = "cf-" + UUID.randomUUID().toString().substring(0, 8);
        long start = System.currentTimeMillis();
        log.info(">>> [CLOUDFLARE AI CALL] requestId={} ts={} model={} steps={} promptLen={}",
                reqId, Instant.now(), properties.getModel(), steps, safePrompt.length());

        try {
            var response = restClient.post()
                    .uri(url)
                    .header("Authorization", "Bearer " + properties.getApiToken().trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toEntity(byte[].class);

            long ms = System.currentTimeMillis() - start;
            byte[] rawBytes = response.getBody();
            MediaType ct = response.getHeaders().getContentType();

            if (rawBytes == null || rawBytes.length == 0) {
                log.warn("<<< [CLOUDFLARE AI RESPONSE] requestId={} status=empty durationMs={}", reqId, ms);
                return new GenerationResult(null, null, "Cloudflare returned an empty image response.");
            }
            if (ct != null && "image".equalsIgnoreCase(ct.getType())) {
                String ext = "png".equalsIgnoreCase(ct.getSubtype()) ? "png" : "jpg";
                log.info("<<< [CLOUDFLARE AI RESPONSE] requestId={} status=200 contentType={} bytes={} durationMs={}",
                        reqId, ct, rawBytes.length, ms);
                return new GenerationResult(rawBytes, ext, null);
            }
            return parseJsonResponse(reqId, ms, rawBytes);
        } catch (RestClientResponseException ex) {
            return handleHttpError(reqId, start, ex);
        } catch (Exception ex) {
            long ms = System.currentTimeMillis() - start;
            log.warn("<<< [CLOUDFLARE AI ERROR] requestId={} error={} durationMs={}",
                    reqId, ex.getClass().getSimpleName(), ms);
            return new GenerationResult(null, null,
                    "Cloudflare Workers AI request timed out or failed. Basic enhancement was applied instead.");
        }
    }

    byte[] downscaleForFlux2(byte[] originalBytes) {
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(originalBytes));
            if (img == null) return originalBytes;
            int w = img.getWidth();
            int h = img.getHeight();
            int maxDim = Math.max(w, h);
            if (maxDim <= FLUX2_MAX_INPUT_DIM) {
                return encodeRgbJpeg(img);
            }
            double scale = (double) FLUX2_MAX_INPUT_DIM / maxDim;
            int nw = Math.max(64, (int) Math.round(w * scale));
            int nh = Math.max(64, (int) Math.round(h * scale));
            BufferedImage resized = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = resized.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(img, 0, 0, nw, nh, null);
            g.dispose();
            return encodeRgbJpeg(resized);
        } catch (Exception ex) {
            return originalBytes;
        }
    }

    private byte[] encodeRgbJpeg(BufferedImage src) throws Exception {
        BufferedImage rgb = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        g.setColor(java.awt.Color.WHITE);
        g.fillRect(0, 0, src.getWidth(), src.getHeight());
        g.drawImage(src, 0, 0, null);
        g.dispose();
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(rgb, "jpg", baos);
        return baos.toByteArray();
    }

    private int clampOutputDim(int dim) {
        int rounded = ((dim + 15) / 16) * 16;
        return Math.max(512, Math.min(1024, rounded));
    }

    private GenerationResult handleHttpError(String reqId, long start, RestClientResponseException ex) {
        int status = ex.getStatusCode().value();
        long ms = System.currentTimeMillis() - start;
        String redacted = redact(ex.getResponseBodyAsString());
        log.warn("<<< [CLOUDFLARE AI ERROR] requestId={} httpStatus={} durationMs={} error={}",
                reqId, status, ms, redacted);

        String userMessage = switch (status) {
            case 401, 403 -> "Cloudflare API token is invalid or missing Workers AI permission (HTTP " + status + ").";
            case 404 -> "Cloudflare account ID or model '" + properties.getModel() + "' not found (HTTP 404).";
            case 429 -> "Cloudflare Workers AI rate limit or daily neuron quota reached (HTTP 429).";
            case 500, 502, 503, 504 -> "Cloudflare Workers AI server error (HTTP " + status + "). Please try again shortly.";
            default -> "Cloudflare Workers AI request failed (HTTP " + status + ").";
        };
        return new GenerationResult(null, null, userMessage + " Basic enhancement was applied instead.");
    }

    GenerationResult parseJsonResponse(String reqId, long durationMs, byte[] rawBytes) {
        try {
            JsonNode root = objectMapper.readTree(rawBytes);
            if (root.has("success") && !root.path("success").asBoolean(true)) {
                String errMsg = root.path("errors").path(0).path("message").asText("Unknown Cloudflare error");
                log.warn("<<< [CLOUDFLARE AI RESPONSE] requestId={} success=false durationMs={} error={}",
                        reqId, durationMs, redact(errMsg));
                return new GenerationResult(null, null, "Cloudflare image generation failed: " + redact(errMsg));
            }
            String base64 = root.path("result").path("image").asText("");
            if (base64.isBlank()) {
                log.warn("<<< [CLOUDFLARE AI RESPONSE] requestId={} status=missing_result_image durationMs={}", reqId, durationMs);
                return new GenerationResult(null, null, "Cloudflare response did not contain an image.");
            }
            if (base64.startsWith("data:") && base64.contains(",")) {
                base64 = base64.substring(base64.indexOf(',') + 1);
            }
            byte[] imageBytes = Base64.getDecoder().decode(base64.trim());
            log.info("<<< [CLOUDFLARE AI RESPONSE] requestId={} status=200 returnedImageBytes={} durationMs={}",
                    reqId, imageBytes.length, durationMs);
            return new GenerationResult(imageBytes, "jpg", null);
        } catch (Exception ex) {
            log.warn("<<< [CLOUDFLARE AI RESPONSE] requestId={} status=invalid_json durationMs={}", reqId, durationMs);
            return new GenerationResult(null, null, "Could not parse Cloudflare image response.");
        }
    }

    private String redact(String text) {
        if (text == null) return "";
        String out = text;
        if (properties.getApiToken() != null && !properties.getApiToken().isBlank()) {
            out = out.replace(properties.getApiToken().trim(), "[REDACTED_TOKEN]");
        }
        if (properties.getAccountId() != null && !properties.getAccountId().isBlank()) {
            out = out.replace(properties.getAccountId().trim(), "[REDACTED_ACCOUNT]");
        }
        return out.length() > 260 ? out.substring(0, 260) : out;
    }
}
