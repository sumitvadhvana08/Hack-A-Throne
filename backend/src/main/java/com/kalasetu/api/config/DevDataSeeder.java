package com.kalasetu.api.config;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.ProductStatus;
import com.kalasetu.api.enums.VerifiedStatus;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Dev-only idempotent seeder populating demo verified artisans and products
 * so the buyer marketplace can load entirely from MySQL.
 */
@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

    private final ArtisanRepository artisanRepository;
    private final ProductRepository productRepository;

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            return;
        }

        log.info("[DevDataSeeder] Seeding demo artisans and craft catalog...");

        Artisan meera = artisanRepository.save(Artisan.builder()
                .name("Meera Devi")
                .cluster("Varanasi Handloom")
                .state("Uttar Pradesh")
                .craftFocus(CraftCategory.textile)
                .preferredLanguage(LanguageCode.hi)
                .verifiedGI(true)
                .verifiedStatus(VerifiedStatus.verified)
                .onboardedAt(LocalDate.now().minusMonths(8))
                .monthlyRevenue(new BigDecimal("185000.00"))
                .completedOrders(34)
                .activeListings(2)
                .productionCapacity("40 sarees / month")
                .bio("Third-generation Banarasi kadhwa silk weaver specializing in heirloom zari motifs.")
                .build());

        Artisan ramesh = artisanRepository.save(Artisan.builder()
                .name("Ramesh Kumhar")
                .cluster("Jaipur Blue Pottery")
                .state("Rajasthan")
                .craftFocus(CraftCategory.pottery)
                .preferredLanguage(LanguageCode.hi)
                .verifiedGI(true)
                .verifiedStatus(VerifiedStatus.verified)
                .onboardedAt(LocalDate.now().minusMonths(6))
                .monthlyRevenue(new BigDecimal("112000.00"))
                .completedOrders(28)
                .activeListings(2)
                .productionCapacity("150 vessels / month")
                .bio("Quartz-glazed turquoise and cobalt blue pottery crafted for hospitality and retail.")
                .build());

        Artisan sukhram = artisanRepository.save(Artisan.builder()
                .name("Sukhram Baghel")
                .cluster("Bastar Dhokra")
                .state("Chhattisgarh")
                .craftFocus(CraftCategory.metalwork)
                .preferredLanguage(LanguageCode.hi)
                .verifiedGI(true)
                .verifiedStatus(VerifiedStatus.verified)
                .onboardedAt(LocalDate.now().minusMonths(5))
                .monthlyRevenue(new BigDecimal("94000.00"))
                .completedOrders(19)
                .activeListings(1)
                .productionCapacity("60 brass pieces / month")
                .bio("Lost-wax Dhokra brass casting preserving tribal sculptural heritage.")
                .build());

        Artisan bhavna = artisanRepository.save(Artisan.builder()
                .name("Bhavna Ben")
                .cluster("Kutch Weavers")
                .state("Gujarat")
                .craftFocus(CraftCategory.textile)
                .preferredLanguage(LanguageCode.gu)
                .verifiedGI(true)
                .verifiedStatus(VerifiedStatus.verified)
                .onboardedAt(LocalDate.now().minusMonths(7))
                .monthlyRevenue(new BigDecimal("128000.00"))
                .completedOrders(24)
                .activeListings(1)
                .productionCapacity("90 shawls / month")
                .bio("Hand-embroidered Kutch wool shawls and mirror-work textiles.")
                .build());

        Artisan nagaraj = artisanRepository.save(Artisan.builder()
                .name("Nagaraj Rao")
                .cluster("Mysuru Rosewood Inlay")
                .state("Karnataka")
                .craftFocus(CraftCategory.wood)
                .preferredLanguage(LanguageCode.en)
                .verifiedGI(true)
                .verifiedStatus(VerifiedStatus.verified)
                .onboardedAt(LocalDate.now().minusMonths(4))
                .monthlyRevenue(new BigDecimal("78000.00"))
                .completedOrders(15)
                .activeListings(1)
                .productionCapacity("50 carvings / month")
                .bio("Fine rosewood inlay elephants and corporate heritage decor.")
                .build());

        Artisan lakshmi = artisanRepository.save(Artisan.builder()
                .name("Lakshmi Das")
                .cluster("Bankura Terracotta")
                .state("West Bengal")
                .craftFocus(CraftCategory.jewelry)
                .preferredLanguage(LanguageCode.en)
                .verifiedGI(false)
                .verifiedStatus(VerifiedStatus.verified)
                .onboardedAt(LocalDate.now().minusMonths(3))
                .monthlyRevenue(new BigDecimal("62000.00"))
                .completedOrders(22)
                .activeListings(1)
                .productionCapacity("200 sets / month")
                .bio("Hand-fired terracotta necklaces and artisan jewelry sets.")
                .build());

        productRepository.saveAll(List.of(
                seedProduct("KS-VAR-1001", meera, CraftCategory.textile,
                        "Banarasi Kadhwa Silk Saree", "बनारसी कढ़वा सिल्क साड़ी",
                        "Handwoven mulberry silk saree with fine gold zari floral motifs.",
                        "[\"silk\",\"zari\",\"banarasi\",\"handloom\"]", "14500", 2, 12, "5007",
                        "/src/assets/images/craft_banarasi_silk_1797765146892.jpg"),
                seedProduct("KS-JAI-1002", ramesh, CraftCategory.pottery,
                        "Jaipur Blue Pottery Floral Vase", "जयपुर ब्लू पॉटरी फूलदान",
                        "Lead-free quartz-glazed ceramic vase hand-painted in cobalt and turquoise.",
                        "[\"pottery\",\"jaipur\",\"ceramic\",\"vase\"]", "1950", 10, 45, "6913",
                        "/src/assets/images/craft_blue_pottery_1797765149344.jpg"),
                seedProduct("KS-BAS-1003", sukhram, CraftCategory.metalwork,
                        "Bastar Dhokra Brass Ritual Lamp", "बस्तर ढोकरा पीतल दीपक",
                        "Traditional lost-wax cast brass lamp crafted by Bastar tribal artisans.",
                        "[\"brass\",\"dhokra\",\"metalwork\",\"lamp\"]", "4800", 5, 20, "8306",
                        "/src/assets/images/craft_dhokra_brass_1797765148418.jpg"),
                seedProduct("KS-KUT-1004", bhavna, CraftCategory.textile,
                        "Kutch Mirror-Work Wool Shawl", "कच्छ मिरर-वर्क ऊनी शॉल",
                        "Warm handwoven wool shawl finished with authentic Rabari mirror embroidery.",
                        "[\"shawl\",\"kutch\",\"embroidery\",\"wool\"]", "3600", 8, 30, "6214",
                        "/src/assets/images/craft_kutch_shawl_1797765150017.jpg"),
                seedProduct("KS-MYS-1005", nagaraj, CraftCategory.wood,
                        "Mysuru Rosewood Inlay Elephant", "मैसूर रोज़वुड इनले हाथी",
                        "Hand-carved rosewood elephant sculpture with delicate natural inlay work.",
                        "[\"woodcraft\",\"rosewood\",\"mysuru\",\"decor\"]", "3200", 6, 25, "4420",
                        "/src/assets/images/craft_wooden_elephant_1797765149498.jpg"),
                seedProduct("KS-BAN-1006", lakshmi, CraftCategory.jewelry,
                        "Bankura Terracotta Statement Necklace", "बांकुरा टेराकोटा हार",
                        "Hand-molded kiln-fired terracotta necklace painted with natural earth pigments.",
                        "[\"terracotta\",\"jewelry\",\"necklace\",\"clay\"]", "1250", 15, 60, "7117",
                        "/src/assets/images/craft_terracotta_necklace_1797765148686.jpg")
        ));

        log.info("[DevDataSeeder] Seeded 6 artisans and 6 craft products.");
    }

    private Product seedProduct(
            String sku,
            Artisan artisan,
            CraftCategory category,
            String titleEn,
            String titleHi,
            String description,
            String tagsJson,
            String priceStr,
            int moq,
            int stock,
            String hsn,
            String imageUrl
    ) {
        BigDecimal price = new BigDecimal(priceStr);
        return Product.builder()
                .sku(sku)
                .artisan(artisan)
                .artisanName(artisan.getName())
                .cluster(artisan.getCluster())
                .state(artisan.getState())
                .category(category)
                .imageUrl(imageUrl)
                .titleEn(titleEn)
                .titleHi(titleHi)
                .descriptionEn(description)
                .descriptionHi(description)
                .bulletsEnJson("[\"Authentic handmade Indian craft\",\"Direct cluster sourcing\"]")
                .bulletsHiJson("[\"प्रामाणिक हस्तनिर्मित भारतीय शिल्प\"]")
                .tagsJson(tagsJson)
                .materialsJson(tagsJson)
                .hsnCode(hsn)
                .gemCategory("Handicrafts & Artisanal Goods")
                .rawMaterialCost(price.multiply(new BigDecimal("0.35")))
                .laborHours(new BigDecimal("8.00"))
                .hourlyLaborRate(new BigDecimal("65.00"))
                .packagingCost(new BigDecimal("80.00"))
                .transportCost(new BigDecimal("60.00"))
                .suggestedPrice(price)
                .priceRangeMin(price.multiply(new BigDecimal("0.88")))
                .priceRangeMax(price.multiply(new BigDecimal("1.14")))
                .price(price)
                .moq(moq)
                .stock(stock)
                .inStock(stock > 0)
                .published(true)
                .moderated(true)
                .status(ProductStatus.published)
                .dataOrigin("simulated_seed")
                .build();
    }
}
