package com.kalasetu.api.service.ai;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.exception.BadRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImagePipelineTest {

    private final LocalImagePipeline pipeline = new LocalImagePipeline();

    @Test
    void detectsDarkPhotoAndReturnsLocalizedTip() {
        BufferedImage dark = new BufferedImage(320, 320, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = dark.createGraphics();
        g.setColor(new Color(22, 20, 24));
        g.fillRect(0, 0, 320, 320);
        g.setColor(new Color(55, 45, 40));
        g.fillOval(100, 100, 120, 120);
        g.dispose();

        LocalImagePipeline.LocalMetrics metrics = pipeline.analyze(dark, "hi");
        assertThat(metrics.lightingScore()).isLessThan(55);
        assertThat(metrics.issues()).anyMatch(i -> i.toLowerCase().contains("dark"));
        assertThat(metrics.tips()).anyMatch(t -> t.contains("रोशनी"));
    }

    @Test
    void enhancesThreeCraftSamplesAndPreservesDimensionsAndDominantColors() {
        // Sample 1: Saree-like indigo textile on light bed
        BufferedImage saree = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g1 = saree.createGraphics();
        g1.setColor(new Color(230, 226, 218));
        g1.fillRect(0, 0, 800, 600);
        g1.setColor(new Color(38, 62, 130));
        g1.fillRect(150, 90, 500, 420);
        g1.setColor(new Color(205, 170, 95));
        g1.drawRect(170, 110, 460, 380);
        g1.dispose();

        // Sample 2: Terracotta pot on gray floor
        BufferedImage pot = new BufferedImage(600, 800, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2 = pot.createGraphics();
        g2.setColor(new Color(145, 145, 142));
        g2.fillRect(0, 0, 600, 800);
        g2.setColor(new Color(186, 98, 62));
        g2.fillOval(150, 220, 300, 360);
        g2.dispose();

        // Sample 3: Dark brass photo
        BufferedImage dark = new BufferedImage(640, 640, BufferedImage.TYPE_INT_RGB);
        Graphics2D g3 = dark.createGraphics();
        g3.setColor(new Color(30, 30, 30));
        g3.fillRect(0, 0, 640, 640);
        g3.setColor(new Color(120, 95, 45));
        g3.fillOval(180, 180, 280, 280);
        g3.dispose();

        BufferedImage enhancedSaree = pipeline.enhanceBasic(saree, "white", "1:1", 800);
        assertThat(enhancedSaree.getWidth()).isEqualTo(800);
        assertThat(enhancedSaree.getHeight()).isEqualTo(800);
        assertThat(pipeline.checkColorAccuracy(saree, enhancedSaree)).isTrue();

        BufferedImage enhancedPot = pipeline.enhanceBasic(pot, "stone", "4:3", 800);
        assertThat(enhancedPot.getWidth()).isEqualTo(800);
        assertThat(enhancedPot.getHeight()).isEqualTo(600);

        BufferedImage enhancedDark = pipeline.enhanceBasic(dark, "linen", "4:5", 800);
        assertThat(enhancedDark.getWidth()).isEqualTo(640);
        assertThat(enhancedDark.getHeight()).isEqualTo(800);

        LocalImagePipeline.LocalMetrics sareeMetrics = pipeline.analyze(saree, "en");
        assertThat(sareeMetrics.dominantColors()).isNotEmpty();
        assertThat(sareeMetrics.dominantColors().get(0)).startsWith("#");
    }

    @Test
    void localStorageSavesUnderUserDirectoryAndBlocksBadExtensions(@TempDir Path tempDir) {
        AiProperties props = new AiProperties();
        props.setUploadDir(tempDir.toString());
        LocalImageStorageService storage = new LocalImageStorageService(props);

        String url = storage.store(42L, new byte[]{1, 2, 3, 4}, "jpg");
        assertThat(url).startsWith("/uploads/42/").endsWith(".jpg");

        assertThatThrownBy(() -> storage.store(42L, new byte[]{1, 2, 3}, "../exe"))
                .isInstanceOf(BadRequestException.class);
    }
}
