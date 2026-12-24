package com.kalasetu.api.config;

import com.kalasetu.api.entity.ComparableMarketItem;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.repository.ComparableMarketItemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Dev-only idempotent seeder ensuring comparable_market_items has 45 curated
 * reference rows (9 per craft category) for the deterministic PricingEngine.
 */
@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class MarketBenchmarkSeeder implements CommandLineRunner {

    private final ComparableMarketItemRepository repository;

    @Override
    public void run(String... args) {
        if (repository.count() >= 40) {
            return;
        }
        log.info("[MarketBenchmarkSeeder] Seeding 45 curated reference benchmark items...");
        repository.deleteAll();
        repository.saveAll(List.of(
                item("Handwoven Banarasi Kadhwa Silk Saree", CraftCategory.textile, "Varanasi, UP", "[\"silk\",\"zari\",\"banarasi\",\"handloom\",\"saree\"]", 48, 14500, "B2B Boutique", 12.5),
                item("Kutch Ahir Mirror-Work Wool Shawl", CraftCategory.textile, "Bhuj, Gujarat", "[\"wool\",\"mirror\",\"embroidery\",\"kutch\",\"shawl\"]", 18, 3600, "D2C Craft Portal", 9.0),
                item("Chanderi Cotton-Silk Dupatta", CraftCategory.textile, "Chanderi, MP", "[\"cotton\",\"silk\",\"dupatta\",\"handloom\",\"zari\"]", 14, 2200, "Retail Boutique", 10.2),
                item("Pochampally Ikat Cotton Saree", CraftCategory.textile, "Pochampally, Telangana", "[\"cotton\",\"ikat\",\"handloom\",\"saree\",\"weave\"]", 24, 3800, "Wholesale Ethnic", 8.5),
                item("Bhagalpuri Tussar Silk Stole", CraftCategory.textile, "Bhagalpur, Bihar", "[\"tussar\",\"silk\",\"stole\",\"handwoven\"]", 8, 1450, "Corporate Gifting", 11.4),
                item("Maheshwari Handloom Saree", CraftCategory.textile, "Maheshwar, MP", "[\"cotton\",\"silk\",\"maheshwari\",\"saree\",\"border\"]", 20, 4200, "B2B Boutique", 9.8),
                item("Bagru Block Print Cotton Table Runner", CraftCategory.textile, "Jaipur, Rajasthan", "[\"cotton\",\"block print\",\"indigo\",\"natural dye\"]", 5, 680, "Hospitality B2B", 13.0),
                item("Kantha Embroidered Cushion Cover Pair", CraftCategory.textile, "Santiniketan, WB", "[\"cotton\",\"kantha\",\"embroidery\",\"cushion\"]", 6, 950, "Home Decor Retail", 7.6),
                item("Pashmina Hand-Spun Plain Stole", CraftCategory.textile, "Srinagar, J&K", "[\"pashmina\",\"wool\",\"handspun\",\"stole\"]", 32, 7800, "Export Gallery", 14.0),

                item("Jaipur Blue Pottery Floral Vase", CraftCategory.pottery, "Jaipur, Rajasthan", "[\"quartz\",\"blue pottery\",\"glazed\",\"ceramic\",\"vase\"]", 8, 1950, "Hospitality B2B", 14.2),
                item("Khurja Hand-Painted Ceramic Tea Set", CraftCategory.pottery, "Khurja, UP", "[\"ceramic\",\"glazed\",\"tea set\",\"painted\"]", 10, 2400, "Cafe & Retail", 11.8),
                item("Bankura Terracotta Decorative Horse", CraftCategory.pottery, "Bankura, WB", "[\"terracotta\",\"clay\",\"folk\",\"sculpture\"]", 12, 1650, "Export Gallery", 9.3),
                item("Longpi Black Stoneware Serving Bowl", CraftCategory.pottery, "Ukhrul, Manipur", "[\"stoneware\",\"black pottery\",\"clay\",\"bowl\"]", 7, 1400, "Hospitality B2B", 12.7),
                item("Molela Terracotta Wall Plaque", CraftCategory.pottery, "Rajsamand, Rajasthan", "[\"terracotta\",\"clay\",\"wall art\",\"relief\"]", 14, 2600, "Interior Designers", 8.9),
                item("Nizamabad Black Clay Diya Set", CraftCategory.pottery, "Azamgarh, UP", "[\"black clay\",\"terracotta\",\"diya\",\"festive\"]", 4, 520, "Festive Gifting", 15.1),
                item("Kutch Hand-Painted Water Matka", CraftCategory.pottery, "Bhuj, Gujarat", "[\"terracotta\",\"clay\",\"matka\",\"painted\"]", 6, 890, "D2C Eco Living", 7.4),
                item("Studio Glazed Ceramic Dinner Plate Set", CraftCategory.pottery, "Andretta, HP", "[\"ceramic\",\"stoneware\",\"plate\",\"glazed\"]", 9, 2900, "Boutique Dining", 10.5),
                item("Blue Pottery Soap Dispenser & Tray", CraftCategory.pottery, "Jaipur, Rajasthan", "[\"blue pottery\",\"quartz\",\"bathroom\",\"decor\"]", 5, 1150, "Hospitality B2B", 13.4),

                item("Bastar Dhokra Brass Ritual Lamp", CraftCategory.metalwork, "Bastar, Chhattisgarh", "[\"brass\",\"dhokra\",\"lost-wax\",\"lamp\"]", 16, 4800, "Export Gallery", 11.0),
                item("Moradabad Hammered Brass Urli Bowl", CraftCategory.metalwork, "Moradabad, UP", "[\"brass\",\"hammered\",\"urli\",\"decor\"]", 10, 2750, "Hospitality B2B", 13.2),
                item("Bidriware Silver Inlay Jewel Box", CraftCategory.metalwork, "Bidar, Karnataka", "[\"zinc\",\"copper\",\"silver inlay\",\"bidri\",\"box\"]", 22, 5400, "Luxury Gifting", 9.6),
                item("Nachiar Koil Brass Lamp", CraftCategory.metalwork, "Thanjavur, TN", "[\"brass\",\"lamp\",\"temple\",\"cast\"]", 18, 4200, "Heritage Retail", 8.8),
                item("Aligarh Cast Brass Door Knocker", CraftCategory.metalwork, "Aligarh, UP", "[\"brass\",\"hardware\",\"cast\",\"vintage\"]", 6, 1280, "Interior Designers", 10.1),
                item("Swamimalai Lost-Wax Bronze Figurine", CraftCategory.metalwork, "Thanjavur, TN", "[\"bronze\",\"lost-wax\",\"sculpture\",\"art\"]", 36, 12500, "Art Collectors", 12.0),
                item("Kutch Copper Coated Wind Bell", CraftCategory.metalwork, "Bhuj, Gujarat", "[\"copper\",\"iron\",\"bell\",\"outdoor\"]", 4, 650, "D2C Craft Portal", 7.9),
                item("Jaipur Meenakari Brass Serving Tray", CraftCategory.metalwork, "Jaipur, Rajasthan", "[\"brass\",\"meenakari\",\"enamel\",\"tray\"]", 9, 2100, "Corporate Gifting", 11.5),
                item("Tikamgarh Dhokra Tribal Musician Set", CraftCategory.metalwork, "Tikamgarh, MP", "[\"brass\",\"dhokra\",\"tribal\",\"figurine\"]", 14, 3400, "Ethical Retail", 10.4),

                item("Mysuru Rosewood Inlay Elephant", CraftCategory.wood, "Mysuru, Karnataka", "[\"rosewood\",\"inlay\",\"woodcraft\",\"elephant\"]", 14, 3200, "Corporate Gifting", 8.4),
                item("Saharanpur Carved Sheesham Spice Box", CraftCategory.wood, "Saharanpur, UP", "[\"sheesham\",\"carved\",\"wood\",\"spice box\"]", 7, 1350, "D2C Home Kitchen", 11.2),
                item("Channapatna Lacquered Wooden Toy Set", CraftCategory.wood, "Ramanagara, Karnataka", "[\"wood\",\"lacquer\",\"toy\",\"painted\"]", 5, 780, "Kids Retail B2B", 13.8),
                item("Kashmir Walnut Wood Carved Jewelry Box", CraftCategory.wood, "Srinagar, J&K", "[\"walnut\",\"wood\",\"carved\",\"box\"]", 18, 4100, "Export Gallery", 9.9),
                item("Kondapalli Hand-Painted Wooden Doll", CraftCategory.wood, "Krishna, AP", "[\"softwood\",\"painted\",\"doll\",\"folk\"]", 6, 920, "Cultural Retail", 7.5),
                item("Jodhpur Mango Wood Serving Platter", CraftCategory.wood, "Jodhpur, Rajasthan", "[\"mango wood\",\"platter\",\"serving\",\"decor\"]", 4.5, 860, "Hospitality B2B", 12.1),
                item("Bastar Carved Wooden Wall Panel", CraftCategory.wood, "Bastar, Chhattisgarh", "[\"teak\",\"carved\",\"wall panel\",\"tribal\"]", 20, 4900, "Interior Designers", 8.7),
                item("Etikoppaka Lacquer Wooden Bangles Box", CraftCategory.wood, "Visakhapatnam, AP", "[\"wood\",\"lacquer\",\"box\",\"storage\"]", 5.5, 980, "Boutique Gifting", 10.3),
                item("Kerala Hand-Carved Kathakali Mask", CraftCategory.wood, "Thrissur, Kerala", "[\"wood\",\"painted\",\"mask\",\"decor\"]", 15, 3600, "Tourism & Export", 9.2),

                item("Bankura Terracotta Statement Necklace", CraftCategory.jewelry, "Bankura, WB", "[\"terracotta\",\"clay\",\"necklace\",\"beads\"]", 6, 1250, "Ethical Retail", 10.6),
                item("Jaipur Meenakari Kundan Jhumka Earrings", CraftCategory.jewelry, "Jaipur, Rajasthan", "[\"brass\",\"meenakari\",\"kundan\",\"earrings\"]", 5, 980, "Boutique Fashion", 13.5),
                item("Tribal Oxidised Brass Choker Set", CraftCategory.jewelry, "Kutch, Gujarat", "[\"brass\",\"oxidised\",\"choker\",\"tribal\"]", 7, 1450, "D2C Craft Portal", 11.9),
                item("Bidri Pendant With Cotton Cord", CraftCategory.jewelry, "Bidar, Karnataka", "[\"zinc\",\"silver inlay\",\"pendant\",\"necklace\"]", 8, 1850, "Gallery Boutique", 8.2),
                item("Hyderabadi Lac Glass Bangle Set", CraftCategory.jewelry, "Hyderabad, Telangana", "[\"lac\",\"glass\",\"bangles\",\"festive\"]", 4, 620, "Wholesale Retail", 12.4),
                item("Dhokra Brass Tribal Cuff Bracelet", CraftCategory.jewelry, "Bastar, Chhattisgarh", "[\"brass\",\"dhokra\",\"bracelet\",\"cuff\"]", 6, 1100, "Export Fashion", 9.7),
                item("Hand-Painted Wooden Beaded Necklace", CraftCategory.jewelry, "Shantiniketan, WB", "[\"wood\",\"beads\",\"painted\",\"necklace\"]", 4.5, 740, "Ethical Retail", 8.8),
                item("Silver-Plated Filigree Drop Earrings", CraftCategory.jewelry, "Cuttack, Odisha", "[\"silver\",\"filigree\",\"earrings\",\"artisan\"]", 9, 2200, "Luxury Boutique", 14.1),
                item("Beadwork Tribal Statement Collar", CraftCategory.jewelry, "Jhabua, MP", "[\"beads\",\"thread\",\"collar\",\"tribal\"]", 8, 1320, "Festival Fashion", 10.0)
        ));
    }

    private ComparableMarketItem item(String title, CraftCategory category, String origin, String keywordsJson, double laborHours, double price, String channel, double trend) {
        return ComparableMarketItem.builder()
                .title(title)
                .category(category)
                .origin(origin)
                .materialKeywordsJson(keywordsJson)
                .laborHours(BigDecimal.valueOf(laborHours))
                .price(BigDecimal.valueOf(price))
                .channel(channel)
                .demandTrendPct(BigDecimal.valueOf(trend))
                .build();
    }
}
