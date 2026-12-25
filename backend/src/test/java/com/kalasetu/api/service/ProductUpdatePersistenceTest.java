package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.ProductRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ProductUpdatePersistenceTest {

    @Autowired private ProductService productService;
    @Autowired private ProductRepository productRepository;
    @Autowired private ArtisanRepository artisanRepository;
    @Autowired private EntityManager entityManager;

    @Test
    void updatesAllMultilingualCatalogFieldsDirectlyOnProduct() {
        Artisan artisan = artisanRepository.saveAndFlush(Artisan.builder()
                .name("Test Artisan")
                .cluster("Kutch")
                .state("Gujarat")
                .craftFocus(CraftCategory.wood)
                .build());

        Product product = productRepository.saveAndFlush(Product.builder()
                .sku("KS-CAT-" + System.nanoTime())
                .artisan(artisan)
                .artisanName(artisan.getName())
                .cluster(artisan.getCluster())
                .category(CraftCategory.wood)
                .imageUrl("https://example.com/painting.jpg")
                .titleEn("Old Title")
                .titleHi("पुराना नाम")
                .suggestedPrice(new BigDecimal("1450.00"))
                .priceRangeMin(new BigDecimal("1200.00"))
                .priceRangeMax(new BigDecimal("1700.00"))
                .price(new BigDecimal("1450.00"))
                .build());

        Long pid = product.getId();
        entityManager.clear();

        Artisan managed = artisanRepository.findById(artisan.getId()).orElseThrow();
        Map<String, Object> patch = Map.ofEntries(
                Map.entry("titleEn", "Radha Krishna Handcrafted Painting"),
                Map.entry("titleHi", "राधा कृष्ण हस्तनिर्मित पेंटिंग"),
                Map.entry("descriptionEn", "Traditional Radha Krishna artwork suitable for home decor."),
                Map.entry("descriptionHi", "यह एक हस्तनिर्मित राधा कृष्ण का चित्र है।"),
                Map.entry("bulletsEn", List.of("Traditional artwork", "Suitable for home decor")),
                Map.entry("bulletsHi", List.of("पारंपरिक कलाकृति", "घर की सजावट के लिए उपयुक्त")),
                Map.entry("tags", List.of("radha-krishna", "painting", "handmade")),
                Map.entry("materials", List.of("canvas", "natural colors")),
                Map.entry("category", "wood"),
                Map.entry("hsnCode", "9701 (suggested, please verify)"),
                Map.entry("gemCategory", "Handicrafts & Artisanal Goods (suggested, please verify)"),
                Map.entry("voiceTranscript", "આ એક રાધા કૃષ્ણની પેઈન્ટિંગ છે"),
                Map.entry("sourceLanguage", "gu")
        );

        Map<String, Object> dto = productService.updateProductForArtisan(managed, pid, patch);
        entityManager.flush();
        entityManager.clear();

        Product reloaded = productRepository.findById(pid).orElseThrow();
        assertThat(reloaded.getTitleEn()).isEqualTo("Radha Krishna Handcrafted Painting");
        assertThat(reloaded.getTitleHi()).isEqualTo("राधा कृष्ण हस्तनिर्मित पेंटिंग");
        assertThat(reloaded.getDescriptionHi()).isEqualTo("यह एक हस्तनिर्मित राधा कृष्ण का चित्र है।");
        assertThat(reloaded.getHsnCode()).isEqualTo("9701 (suggested, please verify)");
        assertThat(reloaded.getSourceLanguage()).isEqualTo(LanguageCode.gu);
        assertThat(reloaded.getVersion()).isEqualTo(1L);
        assertThat(dto.get("tags")).isEqualTo(List.of("radha-krishna", "painting", "handmade"));
    }
}
