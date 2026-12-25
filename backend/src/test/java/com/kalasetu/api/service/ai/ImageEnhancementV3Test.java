package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.config.CloudflareProperties;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.JudgeVerdict;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ImageEnhancementV3Test {

    private final ObjectMapper mapper = new ObjectMapper();
    private final SceneRecipeLoader recipeLoader = new SceneRecipeLoader(mapper);
    private final ImageVerificationGate gate = new ImageVerificationGate();
    private final LocalImagePipeline pipeline = new LocalImagePipeline();
    private final PromptLoader promptLoader = new PromptLoader();

    @Test
    void sceneRecipesMatchExpectedProductsAndIgnoreUnknown() {
        assertThat(recipeLoader.match("blue and white ceramic vase", "textile"))
                .isPresent().get().extracting(SceneRecipeLoader.SceneRecipe::id).isEqualTo("vase_flower_pot");
        assertThat(recipeLoader.match("handloom banarasi silk saree", "other"))
                .isPresent().get().extracting(SceneRecipeLoader.SceneRecipe::id).isEqualTo("textile_saree_dupatta");
        assertThat(recipeLoader.match("brass diya oil lamp", "other"))
                .isPresent().get().extracting(SceneRecipeLoader.SceneRecipe::id).isEqualTo("lamp_diya_lantern");
        assertThat(recipeLoader.match("silver jhumka necklace", "other"))
                .isPresent().get().extracting(SceneRecipeLoader.SceneRecipe::id).isEqualTo("jewelry");
        assertThat(recipeLoader.match("mystery widget xyz", "other")).isEmpty();
    }

    @Test
    void verbatimPromptsLoadAndKeepIdentityLockIntactWhenCompacted() {
        String life = promptLoader.load("image-master-v3.txt", Map.of(
                "productType", "blue and white ceramic vase",
                "detectedCategory", "pottery",
                "patternDescription", "cobalt floral motifs",
                "colorNames", "cobalt blue, ivory white",
                "materialAppearance", "glazed ceramic",
                "shapeDescription", "rounded vase with flared neck",
                "typicalUse", "holding fresh flowers",
                "sceneDirection", "warm wood console beside window light",
                "aspectRatio", "1:1",
                "peoplePolicy", "No people. Show the product alone."
        ));
        assertThat(life).contains("You are a world-class commercial product photographer")
                .contains("STEP 6 - USE-CASE VISUALIZATION")
                .contains("IDENTITY LOCK");

        String studio = promptLoader.load("image-master-v3-studio.txt", Map.of(
                "productType", "blue and white ceramic vase",
                "detectedCategory", "pottery",
                "patternDescription", "cobalt floral motifs",
                "colorNames", "cobalt blue, ivory white",
                "materialAppearance", "glazed ceramic",
                "shapeDescription", "rounded vase with flared neck",
                "typicalUse", "holding fresh flowers",
                "sceneDirection", "pure white studio backdrop",
                "aspectRatio", "1:1"
        ));
        assertThat(studio).contains("STEP 3 - SELECT STUDIO PHOTOGRAPHY CONCEPT")
                .doesNotContain("STEP 6 - USE-CASE VISUALIZATION")
                .contains("No props. No people.");

        CloudflareImageService cf = new CloudflareImageService(new CloudflareProperties(), mapper);
        String compact = cf.compactPreservingLock(life, 1900);
        assertThat(compact.length()).isLessThanOrEqualTo(1900);
        assertThat(compact).contains("PRODUCT FACTS").contains("IDENTITY LOCK");
    }

    @Test
    void maskedGateRejectsSweaterAndAcceptsVaseWithFlowersInOpening() {
        BufferedImage vase = drawVase(new Color(210, 210, 210), false);
        BufferedImage vaseStudioWithFlowers = drawVase(Color.WHITE, true);
        BufferedImage sweater = drawSweater();

        ImageVerificationGate.VerificationResult bad = gate.verifyMasked(vase, sweater, "1:1", false, false);
        assertThat(bad.passed()).isFalse();

        ImageVerificationGate.VerificationResult goodStudio = gate.verifyMasked(vase, drawVase(Color.WHITE, false), "1:1", false, false);
        assertThat(goodStudio.passed()).isTrue();
        assertThat(goodStudio.silhouetteIoU()).isGreaterThan(0.85);

        ImageVerificationGate.VerificationResult goodOpening = gate.verifyMasked(vase, vaseStudioWithFlowers, "1:1", true, true);
        assertThat(goodOpening.passed()).isTrue();
    }

    @Test
    void judgeRulesEnforceIdentityPropsTextAndPeoplePolicy() {
        JudgeVerdict ok = new JudgeVerdict(true, true, true, true, true, false, false, false, true, 0.92, "Same vase");
        assertThat(gate.evaluateJudge(ok, false)).isNull();

        JudgeVerdict propsHide = new JudgeVerdict(true, true, true, true, true, true, false, false, true, 0.92, "Flowers cover motif");
        assertThat(gate.evaluateJudge(propsHide, false)).contains("props hiding");

        JudgeVerdict peopleBlocked = new JudgeVerdict(true, true, true, true, true, false, false, true, true, 0.92, "Model shown");
        assertThat(gate.evaluateJudge(peopleBlocked, false)).contains("peoplePolicy");
        assertThat(gate.evaluateJudge(peopleBlocked, true)).isNull();

        JudgeVerdict watermark = new JudgeVerdict(true, true, true, true, true, false, true, false, true, 0.92, "Text added");
        assertThat(gate.evaluateJudge(watermark, false)).contains("text, logo, or watermark");

        JudgeVerdict lowConf = new JudgeVerdict(true, true, true, true, true, false, false, false, true, 0.55, "Unsure");
        assertThat(gate.evaluateJudge(lowConf, false)).contains("confidence too low");
    }

    @Test
    void pipelineDropsFailedAiOutputAndNeverReturnsSweaterForVase() throws Exception {
        byte[] vaseBytes = toJpeg(drawVase(new Color(210, 210, 210), false));
        byte[] sweaterBytes = toJpeg(drawSweater());

        AiProperties aiProps = new AiProperties(); // unconfigured Gemini -> uses local Stage A & skips judge
        aiProps.setImageCandidates(1);
        CloudflareImageService cfMock = mock(CloudflareImageService.class);
        when(cfMock.isConfigured()).thenReturn(true);
        when(cfMock.isImageToImageModel()).thenReturn(true);
        when(cfMock.editImage(any(), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(new CloudflareImageService.GenerationResult(sweaterBytes, "jpg", null));

        Tier2BgRemovalClient t2 = mock(Tier2BgRemovalClient.class);
        when(t2.isConfigured()).thenReturn(false);

        ImageStorageService storage = (uid, bytes, ext) -> "/uploads/test/out." + ext;
        @SuppressWarnings("unchecked")
        ObjectProvider<org.springframework.ai.chat.client.ChatClient.Builder> provider = mock(ObjectProvider.class);

        GeminiImageEnhancementService service = new GeminiImageEnhancementService(
                aiProps, cfMock, t2, pipeline, gate, storage, promptLoader, recipeLoader,
                new AiResponseCache(), mapper, provider
        );

        ImageEnhanceResult res = service.enhanceImage(1L, vaseBytes, "image/jpeg", "white", "1:1", 1600, "STUDIO", "textile");
        // Must REJECT the sweater and fall back to safe java_cutout preserving the real vase!
        assertThat(res.primaryImage().method()).isEqualTo("java_cutout");
        assertThat(res.primaryImage().aiGeneratedScene()).isFalse();
        assertThat(res.primaryImage().imageOrigin()).isEqualTo("ai_cutout");
        assertThat(res.warnings()).contains("AI_REJECTED_USING_CUTOUT");
        assertThat(res.galleryImages()).isEmpty();
        assertThat(res.width()).isEqualTo(1600);
        assertThat(res.height()).isEqualTo(1600);

        // Verify the untrusted dropdown categoryHint ("textile") was NEVER injected into the prompt
        ArgumentCaptor<String> promptCap = ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(cfMock, org.mockito.Mockito.atLeastOnce())
                .editImage(any(), anyString(), promptCap.capture(), anyInt(), anyInt());
        assertThat(promptCap.getValue()).doesNotContain("Category: textile");
    }

    @Test
    void upscaleIfNeededRaises1024To1600PreservingAspect() {
        BufferedImage img = new BufferedImage(1024, 768, BufferedImage.TYPE_INT_RGB);
        BufferedImage out = pipeline.upscaleIfNeeded(img, 1600);
        assertThat(out.getWidth()).isEqualTo(1600);
        assertThat(out.getHeight()).isEqualTo(1200);
    }

    @Test
    void printsMetricsOnRealDebugImagesWhenPresent() throws Exception {
        java.nio.file.Path dir = java.nio.file.Path.of("..", "build", "image-debug");
        if (!java.nio.file.Files.exists(dir.resolve("vase-input.jpg"))) {
            return;
        }
        BufferedImage vIn = ImageIO.read(dir.resolve("vase-input.jpg").toFile());
        BufferedImage vSt = ImageIO.read(dir.resolve("vase-studio.jpg").toFile());
        BufferedImage vLi = ImageIO.read(dir.resolve("vase-lifestyle.jpg").toFile());
        BufferedImage sIn = ImageIO.read(dir.resolve("saree-input.jpg").toFile());
        BufferedImage sSt = ImageIO.read(dir.resolve("saree-studio.jpg").toFile());
        BufferedImage sLi = ImageIO.read(dir.resolve("saree-lifestyle.jpg").toFile());

        System.out.println("=== REAL IMAGE VERIFICATION METRICS ===");
        System.out.println("vase  STUDIO    : " + gate.verifyMasked(vIn, vSt, "1:1", true, false));
        System.out.println("vase  LIFESTYLE : " + gate.verifyMasked(vIn, vLi, "1:1", true, true));
        System.out.println("saree STUDIO    : " + gate.verifyMasked(sIn, sSt, "1:1", false, false));
        System.out.println("saree LIFESTYLE : " + gate.verifyMasked(sIn, sLi, "1:1", false, true));
        System.out.println("vase  vs SAREE  : " + gate.verifyMasked(vIn, sSt, "1:1", false, false));
        assertThat(gate.verifyMasked(vIn, sSt, "1:1", false, false).passed()).isFalse();
    }

    private BufferedImage drawVase(Color bg, boolean withFlowersInOpening) {
        BufferedImage img = new BufferedImage(600, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(bg);
        g.fillRect(0, 0, 600, 600);
        if (withFlowersInOpening) {
            // Simple small stems above the vase rim (top opening)
            g.setColor(new Color(45, 110, 55));
            g.fillRect(285, 70, 8, 50);
            g.fillRect(305, 65, 8, 55);
            g.setColor(new Color(230, 120, 120));
            g.fillOval(275, 50, 26, 26);
            g.fillOval(300, 46, 26, 26);
        }
        g.setColor(new Color(245, 248, 255));
        g.fillOval(200, 160, 200, 310);
        g.setColor(new Color(25, 65, 165));
        g.fillRect(240, 115, 120, 65);
        g.fillOval(230, 230, 140, 120);
        g.setColor(new Color(245, 248, 255));
        g.fillOval(265, 260, 70, 60);
        g.dispose();
        return img;
    }

    private BufferedImage drawSweater() {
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

    private byte[] toJpeg(BufferedImage img) throws Exception {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "jpg", baos);
        return baos.toByteArray();
    }
}
