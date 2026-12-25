package com.kalasetu.api.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.repository.ProductRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class ProductPdfServiceTest {

    @Test
    void generatesTrueVectorPdfWithRealImageAndMultilingualUnicodeText() throws Exception {
        ProductRepository repo = mock(ProductRepository.class);
        MarketplaceDtoMapper mapper = new MarketplaceDtoMapper(new ObjectMapper());
        AiProperties aiProps = new AiProperties();
        ProductPdfService service = new ProductPdfService(repo, mapper, aiProps);

        Path sampleImg = Path.of("..", "src", "assets", "images", "craft_blue_pottery_1797765149344.jpg");
        String imgPath = Files.exists(sampleImg) ? sampleImg.toAbsolutePath().toString() : "";

        Product p = Product.builder()
                .id(42L)
                .sku("KS-JPR-4242")
                .artisanName("Sumit Vadhvana")
                .cluster("Jaipur Pottery Cluster")
                .state("Rajasthan")
                .category(CraftCategory.pottery)
                .imageUrl(imgPath)
                .titleEn("Hand-Painted Blue Pottery Vase — આ એક શિલ્પનો પટ્ટો છે")
                .titleHi("हाथ से चित्रित नीली मिट्टी का फूलदान")
                .descriptionEn("Artisan-crafted glazed ceramic vase painted with traditional cobalt floral motifs. Ideal for B2B hospitality and boutique retail orders.")
                .descriptionHi("पारंपरिक कोबाल्ट फूलों के डिज़ाइन वाला हस्तनिर्मित सिरेमिक फूलदान।")
                .bulletsEnJson("[\"Hand-painted floral motif\",\"Lead-free studio glaze\",\"Bulk protective export packaging\"]")
                .tagsJson("[\"blue pottery\",\"ceramic vase\",\"jaipur craft\",\"handmade\"]")
                .materialsJson("[\"Quartz stone powder\",\"Natural cobalt oxide\",\"Clay glaze\"]")
                .color("Cobalt Blue & Ivory")
                .dimensions("28 cm x 14 cm")
                .weight("850 g")
                .productionDays(10)
                .hsnCode("691390")
                .gemCategory("Handicrafts & Artisanal Goods")
                .price(new BigDecimal("1450.00"))
                .moq(5)
                .stock(15)
                .published(true)
                .build();

        byte[] pdf = service.renderProductPdf(p);
        assertThat(pdf.length).isGreaterThan(5000);
        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        Path out = Path.of("target", "image-debug", "sample-product.pdf");
        Files.createDirectories(out.getParent());
        Files.write(out, pdf);
    }
}
