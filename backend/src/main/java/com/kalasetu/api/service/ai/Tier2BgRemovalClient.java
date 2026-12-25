package com.kalasetu.api.service.ai;

import com.kalasetu.api.config.AiProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;

/**
 * Optional Tier-2 AI segmentation client calling a local rembg microservice
 * configured via kalasetu.ai.bg-removal-url (e.g. http://127.0.0.1:8090/remove-bg).
 * Returns null cleanly if unconfigured or unreachable.
 */
@Slf4j
@Service
public class Tier2BgRemovalClient {

    private final AiProperties aiProperties;
    private final RestClient restClient;

    public Tier2BgRemovalClient(AiProperties aiProperties) {
        this.aiProperties = aiProperties;
        this.restClient = RestClient.builder().build();
    }

    public boolean isConfigured() {
        String url = aiProperties.getBgRemovalUrl();
        return url != null && !url.isBlank();
    }

    public BufferedImage removeBackground(byte[] imageBytes, String mimeType) {
        if (!isConfigured() || imageBytes == null || imageBytes.length == 0) {
            return null;
        }
        String url = aiProperties.getBgRemovalUrl().trim();
        long start = System.currentTimeMillis();
        try {
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            String ext = "image/png".equalsIgnoreCase(mimeType) ? "png" : "jpg";
            body.add("file", new ByteArrayResource(imageBytes) {
                @Override
                public String getFilename() {
                    return "product." + ext;
                }
            });

            byte[] pngBytes = restClient.post()
                    .uri(url)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(byte[].class);

            if (pngBytes == null || pngBytes.length == 0) {
                return null;
            }
            BufferedImage rgba = ImageIO.read(new ByteArrayInputStream(pngBytes));
            log.info("<<< [TIER2 REMBG] status=200 durationMs={} bytes={}", System.currentTimeMillis() - start, pngBytes.length);
            return rgba;
        } catch (Exception ex) {
            log.warn("<<< [TIER2 REMBG] unavailable ({}), falling back to safe Java cutout", ex.getClass().getSimpleName());
            return null;
        }
    }
}
