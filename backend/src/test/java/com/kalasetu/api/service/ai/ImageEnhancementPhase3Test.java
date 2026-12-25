package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.config.CloudflareProperties;
import com.kalasetu.api.dto.ai.ImageEnhanceResult;
import com.kalasetu.api.dto.ai.ImageEnhanceResult.JudgeVerdict;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.ai.chat.client.ChatClient;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Mandatory Phase 3 automated assertions using the 8-image test dataset in src/test/resources/images/.
 * Runs fully offline and deterministically on every `mvn test`.
 */
class ImageEnhancementPhase3Test {

    private static final List<String> TEST_IMAGES = List.of(
            "01_blue_white_vase.jpg",
            "02_silk_saree.jpg",
            "03_brass_bird_dhokra.jpg",
            "04_carved_wood_elephant.jpg",
            "05_silver_jewelry_necklace.jpg",
            "06_woven_cane_baskets.jpg",
            "07_bidri_pitcher.jpg",
            "08_dark_blurry_vase.jpg"
    );

    private final ObjectMapper mapper = new ObjectMapper();
    private final SceneRecipeLoader recipeLoader = new SceneRecipeLoader(mapper);
    private final ImageVerificationGate gate = new ImageVerificationGate();
    private final LocalImagePipeline pipeline = new LocalImagePipeline();
    private final PromptLoader promptLoader = new PromptLoader();

    @Test
    void testDatasetHasAtLeastEightReadableImages() throws IOException {
        assertThat(TEST_IMAGES).hasSizeGreaterThanOrEqualTo(8);
        for (String name : TEST_IMAGES) {
            byte[] bytes = loadImage(name);
            BufferedImage img = ImageIO.read(new java.io.ByteArrayInputStream(bytes));
            assertThat(img).as("Image %s must decode cleanly", name).isNotNull();
            assertThat(img.getWidth()).isGreaterThan(100);
            assertThat(img.getHeight()).isGreaterThan(100);
        }
    }

    @Test
    void vaseNeverPassesAsAnotherObject() throws IOException {
        BufferedImage vase = readImage("01_blue_white_vase.jpg");
        BufferedImage saree = readImage("02_silk_saree.jpg");
        BufferedImage brassBird = readImage("03_brass_bird_dhokra.jpg");
        BufferedImage elephant = readImage("04_carved_wood_elephant.jpg");

        assertThat(gate.verifyMasked(vase, saree, "1:1", true, false).passed()).isFalse();
        assertThat(gate.verifyMasked(vase, brassBird, "1:1", true, false).passed()).isFalse();
        assertThat(gate.verifyMasked(vase, elephant, "1:1", true, false).passed()).isFalse();
    }

    @Test
    void propsCannotHidePatternAndPeopleCannotAppearWhenPolicyForbids() {
        JudgeVerdict clean = new JudgeVerdict(true, true, true, true, true, false, false, false, true, 0.91, "OK");
        assertThat(gate.evaluateJudge(clean, false)).isNull();

        JudgeVerdict hiddenPattern = new JudgeVerdict(true, true, true, true, true, true, false, false, true, 0.91, "Flowers block motif");
        assertThat(gate.evaluateJudge(hiddenPattern, false)).isNotBlank();

        JudgeVerdict withPerson = new JudgeVerdict(true, true, true, true, true, false, false, true, true, 0.91, "Model shown");
        assertThat(gate.evaluateJudge(withPerson, false)).contains("peoplePolicy");
        assertThat(gate.evaluateJudge(withPerson, true)).isNull();
    }

    @Test
    void failedLifestyleIsDroppedAndNeverReturned() throws Exception {
        byte[] vaseBytes = loadImage("01_blue_white_vase.jpg");
        byte[] wrongObjectBytes = loadImage("02_silk_saree.jpg");

        AiProperties aiProps = new AiProperties();
        aiProps.setImageCandidates(1);

        CloudflareImageService cfMock = mock(CloudflareImageService.class);
        when(cfMock.isConfigured()).thenReturn(true);
        when(cfMock.isImageToImageModel()).thenReturn(true);
        // First call (STUDIO) returns valid vase; subsequent calls (LIFESTYLE) return wrong object (saree)
        AtomicInteger call = new AtomicInteger(0);
        when(cfMock.editImage(any(), anyString(), anyString(), anyInt(), anyInt()))
                .thenAnswer(inv -> {
                    int n = call.incrementAndGet();
                    return new CloudflareImageService.GenerationResult(n == 1 ? vaseBytes : wrongObjectBytes, "jpg", null);
                });

        Tier2BgRemovalClient t2 = mock(Tier2BgRemovalClient.class);
        when(t2.isConfigured()).thenReturn(false);

        AtomicInteger stored = new AtomicInteger(0);
        ImageStorageService storage = (uid, bytes, ext) -> "/uploads/test/item-" + stored.incrementAndGet() + "." + ext;
        @SuppressWarnings("unchecked")
        ObjectProvider<ChatClient.Builder> provider = mock(ObjectProvider.class);

        GeminiImageEnhancementService service = new GeminiImageEnhancementService(
                aiProps, cfMock, t2, pipeline, gate, storage, promptLoader, recipeLoader,
                new AiResponseCache(), mapper, provider
        );

        ImageEnhanceResult res = service.enhanceImage(1L, vaseBytes, "image/jpeg", "white", "1:1", 1600, "LIFESTYLE", "pottery");
        assertThat(res.galleryImages()).as("Failed lifestyle image must never be returned").isEmpty();
        assertThat(res.primaryImage().style()).isEqualTo("STUDIO");
        assertThat(res.primaryImage().url()).isNotBlank();
        // Either lifestyle was rejected after passing studio, or local Stage A skipped lifestyle safely
        assertThat(res.warnings().contains("LIFESTYLE_REJECTED_USING_STUDIO")
                || res.notes().stream().anyMatch(n -> n.contains("No safe lifestyle scene"))).isTrue();
    }

    @Test
    void keyEmptyRunReturnsCleanAiCutoutAndExactAspectRatios() throws Exception {
        AiProperties emptyAi = new AiProperties(); // no GEMINI_API_KEY
        CloudflareImageService emptyCf = new CloudflareImageService(new CloudflareProperties(), mapper);
        Tier2BgRemovalClient emptyT2 = mock(Tier2BgRemovalClient.class);
        when(emptyT2.isConfigured()).thenReturn(false);

        AtomicInteger stored = new AtomicInteger(0);
        Path outDir = Path.of("..", "build", "image-debug", "phase3-key-empty");
        Files.createDirectories(outDir);
        ImageStorageService storage = (uid, bytes, ext) -> {
            try {
                Path target = outDir.resolve("out-" + stored.incrementAndGet() + "." + ext);
                Files.write(target, bytes);
                return target.toString();
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
        };
        @SuppressWarnings("unchecked")
        ObjectProvider<ChatClient.Builder> provider = mock(ObjectProvider.class);

        GeminiImageEnhancementService service = new GeminiImageEnhancementService(
                emptyAi, emptyCf, emptyT2, pipeline, gate, storage, promptLoader, recipeLoader,
                new AiResponseCache(), mapper, provider
        );

        byte[] vaseBytes = loadImage("01_blue_white_vase.jpg");
        ImageEnhanceResult r11 = service.enhanceImage(1L, vaseBytes, "image/jpeg", "white", "1:1", 1600, "AUTO", "pottery");
        ImageEnhanceResult r43 = service.enhanceImage(1L, vaseBytes, "image/jpeg", "stone", "4:3", 1600, "STUDIO", "pottery");
        ImageEnhanceResult r45 = service.enhanceImage(1L, vaseBytes, "image/jpeg", "linen", "4:5", 1600, "LIFESTYLE", "pottery");

        assertThat(r11.primaryImage().imageOrigin()).isEqualTo("ai_cutout");
        assertThat(r11.primaryImage().aiGeneratedScene()).isFalse();
        assertThat(r11.galleryImages()).isEmpty();
        assertThat(r11.width()).isEqualTo(1600);
        assertThat(r11.height()).isEqualTo(1600);

        assertThat(r43.width()).isEqualTo(1600);
        assertThat(r43.height()).isEqualTo(1200);

        assertThat(r45.width()).isEqualTo(1280);
        assertThat(r45.height()).isEqualTo(1600);

        // Verify all 8 real images succeed safely with empty keys (never throw, never return null URL)
        for (String name : TEST_IMAGES) {
            byte[] bytes = loadImage(name);
            ImageEnhanceResult res = service.enhanceImage(1L, bytes, "image/jpeg", "white", "1:1", 1600, "AUTO", null);
            assertThat(res.primaryImage().url()).as("URL for %s", name).isNotBlank();
            assertThat(res.primaryImage().aiGeneratedScene()).as("Key-empty run must never claim AI scene for %s", name).isFalse();
            assertThat(res.galleryImages()).isEmpty();
            assertThat(res.width()).isEqualTo(1600);
            assertThat(res.height()).isEqualTo(1600);
        }
    }

    private byte[] loadImage(String name) throws IOException {
        try (InputStream in = getClass().getResourceAsStream("/images/" + name)) {
            assertThat(in).as("Missing test resource /images/%s", name).isNotNull();
            return in.readAllBytes();
        }
    }

    private BufferedImage readImage(String name) throws IOException {
        BufferedImage img = ImageIO.read(new java.io.ByteArrayInputStream(loadImage(name)));
        assertThat(img).isNotNull();
        return img;
    }
}
