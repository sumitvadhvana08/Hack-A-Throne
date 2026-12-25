package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.CloudflareProperties;
import org.junit.jupiter.api.Test;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import javax.imageio.ImageIO;

import static org.assertj.core.api.Assertions.assertThat;

class CloudflareImageServiceTest {

    @Test
    void detectsFlux2ModelsAsImageToImage() {
        CloudflareProperties props = new CloudflareProperties();
        props.setModel("@cf/black-forest-labs/flux-2-klein-9b");
        CloudflareImageService service = new CloudflareImageService(props, new ObjectMapper());
        assertThat(service.isImageToImageModel()).isTrue();

        props.setModel("@cf/black-forest-labs/flux-2-klein-4b");
        assertThat(service.isImageToImageModel()).isTrue();

        props.setModel("@cf/black-forest-labs/flux-1-schnell");
        assertThat(service.isImageToImageModel()).isFalse();
    }

    @Test
    void downscalesLargeReferenceImageForFlux2() throws Exception {
        BufferedImage large = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = large.createGraphics();
        g.setColor(new Color(40, 80, 180));
        g.fillRect(0, 0, 800, 600);
        g.dispose();
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(large, "jpg", baos);

        CloudflareImageService service = new CloudflareImageService(new CloudflareProperties(), new ObjectMapper());
        byte[] resizedBytes = service.downscaleForFlux2(baos.toByteArray());
        BufferedImage out = ImageIO.read(new ByteArrayInputStream(resizedBytes));

        assertThat(out).isNotNull();
        assertThat(Math.max(out.getWidth(), out.getHeight())).isLessThanOrEqualTo(508);
        assertThat(out.getWidth()).isGreaterThan(out.getHeight());
    }

    @Test
    void returnsHelpfulErrorWhenNotConfigured() {
        CloudflareImageService service = new CloudflareImageService(new CloudflareProperties(), new ObjectMapper());
        CloudflareImageService.GenerationResult res = service.generateImage("ceramic vase on white studio background");
        assertThat(res.isSuccess()).isFalse();
        assertThat(res.errorNote()).contains("CLOUDFLARE_ACCOUNT_ID");
    }

    @Test
    void parsesStandardCloudflareJsonBase64Envelope() {
        CloudflareProperties props = new CloudflareProperties();
        props.setAccountId("acct-test");
        props.setApiToken("tok-test");
        CloudflareImageService service = new CloudflareImageService(props, new ObjectMapper());

        byte[] fakeJpeg = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x01, 0x02, 0x03};
        String b64 = Base64.getEncoder().encodeToString(fakeJpeg);
        String json = "{\"success\":true,\"errors\":[],\"result\":{\"image\":\"" + b64 + "\"}}";

        CloudflareImageService.GenerationResult res = service.parseJsonResponse("cf-test", 120, json.getBytes(StandardCharsets.UTF_8));
        assertThat(res.isSuccess()).isTrue();
        assertThat(res.extension()).isEqualTo("jpg");
        assertThat(res.imageBytes()).isEqualTo(fakeJpeg);
    }

    @Test
    void handlesCloudflareSuccessFalseAndRedactsSecrets() {
        CloudflareProperties props = new CloudflareProperties();
        props.setAccountId("secret-acct");
        props.setApiToken("secret-tok");
        CloudflareImageService service = new CloudflareImageService(props, new ObjectMapper());

        String json = "{\"success\":false,\"errors\":[{\"message\":\"Invalid token secret-tok for secret-acct\"}]}";
        CloudflareImageService.GenerationResult res = service.parseJsonResponse("cf-err", 50, json.getBytes(StandardCharsets.UTF_8));
        assertThat(res.isSuccess()).isFalse();
        assertThat(res.errorNote()).doesNotContain("secret-tok").doesNotContain("secret-acct");
    }
}
