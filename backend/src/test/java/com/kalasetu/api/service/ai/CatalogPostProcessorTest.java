package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.dto.ai.CatalogRequest;
import com.kalasetu.api.dto.ai.CatalogResult;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CatalogPostProcessorTest {

    private final CatalogPostProcessor postProcessor = new CatalogPostProcessor(new ObjectMapper());
    private final CatalogFallbackGenerator fallbackGenerator = new CatalogFallbackGenerator(postProcessor);

    @Test
    void parsesValidGeminiJsonAndEnforcesLimitsAndStripsUnsupportedClaims() {
        String longTitle = "GI tag Pure silk Handwoven Banarasi Saree With Extra Detailed Craftsmanship Heritage Finish For Buyers";
        String json = """
                ```json
                {
                  "en": {
                    "title": "%s",
                    "shortDescription": "An organic pure silk saree crafted with care and GI tag heritage appeal for boutique wholesale buyers looking for traditional Indian textiles today.",
                    "longDescription": "Beautiful handwoven saree made with traditional loom work and pure silk feel.",
                    "bullets": ["Handwoven loom craft"],
                    "tags": ["saree", "handmade"]
                  },
                  "hi": {
                    "title": "बनारसी हस्तनिर्मित साड़ी",
                    "shortDescription": "बुटिक और थोक खरीदारों के लिए सुंदर हस्तनिर्मित साड़ी।",
                    "longDescription": "पारंपरिक करघे पर तैयार हस्तनिर्मित साड़ी।",
                    "bullets": ["कारीगर द्वारा तैयार"],
                    "tags": ["साड़ी"]
                  },
                  "materials": ["silk"],
                  "color": "indigo",
                  "technique": "handloom",
                  "suggestedDimensions": "5.5m",
                  "careInstructions": "Dry clean only.",
                  "hsnCode": "5007",
                  "gemCategory": "Handloom Sarees",
                  "productionDaysEstimate": 10
                }
                ```
                """.formatted(longTitle);

        // Artisan never said "GI tag", "organic", or "pure silk"
        String artisanSource = "indigo handwoven saree 5.5 meter dry clean";

        CatalogResult result = postProcessor.parseAndValidate(json, artisanSource, "gemini");

        assertThat(result.dataOrigin()).isEqualTo("gemini");
        assertThat(result.en().title().length()).isLessThanOrEqualTo(80);
        assertThat(result.en().title().toLowerCase()).doesNotContain("gi tag").doesNotContain("pure silk");
        assertThat(result.en().shortDescription().length()).isLessThanOrEqualTo(160);
        assertThat(result.en().shortDescription().toLowerCase()).doesNotContain("organic").doesNotContain("pure silk").doesNotContain("gi tag");
        assertThat(result.en().bullets().size()).isBetween(3, 6);
        assertThat(result.en().tags().size()).isBetween(8, 12);
        assertThat(result.hi().title()).contains("बनारसी");
        assertThat(result.hsnCode()).contains("suggested, please verify");
        assertThat(result.gemCategory()).contains("suggested, please verify");
    }

    @Test
    void keepsClaimsWhenArtisanExplicitlySaidThem() {
        String json = """
                {
                  "en": {
                    "title": "Pure silk Handloom Saree",
                    "shortDescription": "Handmade pure silk saree.",
                    "longDescription": "Pure silk saree.",
                    "bullets": ["Pure silk weave", "Handloom", "Direct sourcing"],
                    "tags": ["saree", "silk", "handloom", "indian", "craft", "b2b", "wholesale", "kalasetu"]
                  },
                  "hi": {
                    "title": "हस्तनिर्मित साड़ी",
                    "shortDescription": "कारीगर साड़ी।",
                    "longDescription": "कारीगर साड़ी।",
                    "bullets": ["बुनकर", "हाथ", "साड़ी"],
                    "tags": ["साड़ी", "हस्तनिर्मित", "कलासेतु", "थोक", "शिल्प", "भारत", "वस्त्र", "b2b"]
                  },
                  "materials": ["silk"],
                  "color": "red",
                  "technique": "handloom",
                  "suggestedDimensions": "5.5m",
                  "careInstructions": "Dry clean",
                  "hsnCode": "5007",
                  "gemCategory": "Sarees",
                  "productionDaysEstimate": 8
                }
                """;
        CatalogResult result = postProcessor.parseAndValidate(json, "this is pure silk handloom saree", "gemini");
        assertThat(result.en().title().toLowerCase()).contains("pure silk");
    }

    @Test
    void throwsOnMalformedJsonSoServiceCanRetryAndFallback() {
        assertThatThrownBy(() -> postProcessor.parseAndValidate("{not valid json", "pottery", "gemini"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void keywordFallbackCoversMajorCraftCategories() {
        CatalogResult pottery = fallbackGenerator.generate(
                new CatalogRequest("Jaipur blue pottery flower vase", "en", "pottery", null, null, null)
        );
        assertThat(pottery.dataOrigin()).isEqualTo("fallback_simulated");
        assertThat(pottery.en().title()).containsIgnoringCase("Pottery");
        assertThat(pottery.hsnCode()).contains("6913");

        CatalogResult brass = fallbackGenerator.generate(
                new CatalogRequest("Bastar dhokra brass lamp", "en", "metalwork", null, null, null)
        );
        assertThat(brass.en().title()).containsIgnoringCase("Metalwork");
        assertThat(brass.hsnCode()).contains("8306");
    }
}
