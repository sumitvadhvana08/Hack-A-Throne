package com.kalasetu.api.service.ai;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class ImageVerificationAndCutoutTest {

    private final ImageVerificationGate gate = new ImageVerificationGate();
    private final LocalImagePipeline pipeline = new LocalImagePipeline();

    @Test
    void rejectsSweaterWhenInputIsBlueAndWhiteVase() {
        BufferedImage vase = drawBlueWhiteVase();
        BufferedImage sweater = drawGreyCreamSweater();

        ImageVerificationGate.VerificationResult res = gate.verify(vase, sweater, "1:1");
        assertThat(res.passed()).isFalse();
    }

    @Test
    void uniformGreyBackgroundVaseGetsCleanCutoutAndPassesVerification() throws Exception {
        BufferedImage vase = drawBlueWhiteVase();
        LocalImagePipeline.StageDOutcome out = pipeline.enhanceWithSafeCutout(vase, "white", "1:1", 800);

        assertThat(out.method()).isEqualTo("java_cutout");
        assertThat(out.backgroundRemoved()).isTrue();
        assertThat(out.image().getWidth()).isEqualTo(800);
        assertThat(out.image().getHeight()).isEqualTo(800);

        Path debugDir = Path.of("target/image-debug");
        Files.createDirectories(debugDir);
        ImageIO.write(vase, "jpg", debugDir.resolve("vase-input.jpg").toFile());
        ImageIO.write(out.image(), "jpg", debugDir.resolve("vase-cutout-output.jpg").toFile());

        ImageVerificationGate.VerificationResult check = gate.verify(vase, out.image(), "1:1");
        assertThat(check.passed()).as(check.toString()).isTrue();
    }

    @Test
    void clutteredBackgroundUsesSafeBasicEnhancementWithoutFakingCutout() {
        BufferedImage cluttered = new BufferedImage(600, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = cluttered.createGraphics();
        // High-variance noisy border simulating clutter
        for (int y = 0; y < 600; y += 12) {
            for (int x = 0; x < 600; x += 12) {
                g.setColor(((x + y) % 24 == 0) ? Color.DARK_GRAY : Color.LIGHT_GRAY);
                g.fillRect(x, y, 12, 12);
            }
        }
        g.setColor(new Color(180, 90, 50));
        g.fillOval(180, 150, 240, 300);
        g.dispose();

        LocalImagePipeline.StageDOutcome out = pipeline.enhanceWithSafeCutout(cluttered, "linen", "4:3", 800);
        assertThat(out.method()).isEqualTo("java_basic");
        assertThat(out.backgroundRemoved()).isFalse();
        assertThat(out.image().getWidth()).isEqualTo(800);
        assertThat(out.image().getHeight()).isEqualTo(600);
    }

    private BufferedImage drawBlueWhiteVase() {
        BufferedImage img = new BufferedImage(600, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        // Uniform neutral grey background
        g.setColor(new Color(210, 210, 210));
        g.fillRect(0, 0, 600, 600);
        // Blue and white ceramic vase
        g.setColor(new Color(245, 248, 255));
        g.fillOval(200, 160, 200, 310);
        g.setColor(new Color(25, 65, 165));
        g.fillRect(240, 110, 120, 70);
        g.fillOval(230, 230, 140, 120);
        g.setColor(new Color(245, 248, 255));
        g.fillOval(265, 260, 70, 60);
        g.dispose();
        return img;
    }

    private BufferedImage drawGreyCreamSweater() {
        BufferedImage img = new BufferedImage(600, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 600, 600);
        g.setColor(new Color(165, 155, 140));
        g.fillRect(140, 140, 320, 320);
        g.setColor(new Color(235, 228, 212));
        for (int y = 160; y < 440; y += 28) {
            g.fillRect(140, y, 320, 12);
        }
        g.dispose();
        return img;
    }
}
