package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.CatalogRequest;
import com.kalasetu.api.dto.ai.CatalogResult;
import com.kalasetu.api.dto.ai.CatalogResult.LocalizedListing;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

/**
 * Deterministic keyword-based catalog fallback when Gemini is unconfigured, times out, or fails.
 */
@Component
@RequiredArgsConstructor
public class CatalogFallbackGenerator {

    private final CatalogPostProcessor postProcessor;

    public CatalogResult generate(CatalogRequest request) {
        String transcript = request.transcript() == null ? "" : request.transcript().trim();
        String combined = (transcript + " " + (request.category() == null ? "" : request.category())
                + " " + (request.extraNotes() == null ? "" : request.extraNotes())).toLowerCase(Locale.ROOT);

        Template t = selectTemplate(combined);

        String shortEn = transcript.isBlank()
                ? t.shortDescEn()
                : (transcript.length() > 120 ? transcript.substring(0, 120).trim() + "..." : transcript);
        String longEn = transcript.isBlank() ? t.longDescEn() : t.longDescEn() + " Artisan notes: " + transcript;
        String longHi = transcript.isBlank() ? t.longDescHi() : t.longDescHi() + " कारीगर का विवरण: " + transcript;

        CatalogResult draft = new CatalogResult(
                new LocalizedListing(t.titleEn(), shortEn, longEn, t.bulletsEn(), t.tagsEn()),
                new LocalizedListing(t.titleHi(), t.shortDescHi(), longHi, t.bulletsHi(), t.tagsHi()),
                t.materials(),
                "unverified",
                t.technique(),
                "unverified",
                t.care(),
                t.hsnCode(),
                t.gemCategory(),
                t.productionDays(),
                "fallback_simulated"
        );
        return postProcessor.sanitize(draft, combined, "fallback_simulated");
    }

    private Template selectTemplate(String text) {
        if (containsAny(text, "saree", "sari", "silk", "loom", "shawl", "textile", "cotton", "weav", "banarasi", "kutch")) {
            return new Template(
                    "Handcrafted Woven Textile Piece",
                    "हस्तनिर्मित बुना हुआ वस्त्र",
                    "Handcrafted textile created by an independent Indian weaver for B2B buyers.",
                    "भारतीय कारीगर द्वारा बुना गया हस्तनिर्मित वस्त्र।",
                    "Traditional crafted textile piece prepared directly by an artisan unit. Review fabric details, dimensions, and care instructions before publishing.",
                    "भारतीय कारीगर द्वारा तैयार पारंपरिक वस्त्र। प्रकाशित करने से पहले कपड़े, आकार और देखभाल की जानकारी जांच लें।",
                    List.of("Handcrafted textile made by artisan unit", "Suitable for boutique and B2B orders", "Please verify exact fabric composition"),
                    List.of("कारीगर द्वारा तैयार हस्तनिर्मित वस्त्र", "बुटीक और थोक ऑर्डर के लिए उपयुक्त", "कपड़े की सटीक जानकारी जांच लें"),
                    List.of("handwoven", "textile", "indian-textile", "artisan-made", "handmade", "ethnic-wear", "b2b-craft", "kalasetu"),
                    List.of("हस्तनिर्मित", "वस्त्र", "बुनाई", "भारतीय-शिल्प", "कारीगर", "थोक-ऑर्डर", "टेक्सटाइल", "कलासेतु"),
                    List.of("Fabric (unverified)"),
                    "Handwoven (unverified)",
                    "Dry clean or gentle hand wash; store away from direct sunlight.",
                    "5007 (suggested, please verify)",
                    "Handloom Textiles & Sarees (suggested, please verify)",
                    10
            );
        }
        if (containsAny(text, "pottery", "vase", "ceramic", "clay", "terracotta pot", "kulhad", "matka", "blue pottery")) {
            return new Template(
                    "Handcrafted Ceramic & Pottery Decor",
                    "हस्तनिर्मित मिट्टी व सिरेमिक शिल्प",
                    "Artisan-made decorative pottery piece suitable for retail and hospitality buyers.",
                    "रिटेल और हॉस्पिटैलिटी के लिए हस्तनिर्मित मिट्टी का उत्पाद।",
                    "Individually shaped pottery item crafted by an Indian artisan studio. Verify glaze safety, dimensions, and packaging details before publishing.",
                    "भारतीय कारीगर द्वारा हाथ से बना मिट्टी/सिरेमिक उत्पाद। प्रकाशित करने से पहले आकार, ग्लेज़ और पैकेजिंग की जांच करें।",
                    List.of("Individually shaped handcrafted pottery", "Ideal for home decor and hospitality", "Protective foam packaging recommended"),
                    List.of("हाथ से बना अनोखा मिट्टी का शिल्प", "होम डेकोर और होटल के लिए उपयुक्त", "सुरक्षित पैकेजिंग की सलाह"),
                    List.of("pottery", "ceramic", "handmade-decor", "indian-pottery", "artisan-made", "clay-craft", "b2b-decor", "kalasetu"),
                    List.of("मिट्टी-शिल्प", "सिरेमिक", "हस्तनिर्मित", "होम-डेकोर", "कारीगर", "भारतीय-शिल्प", "थोक", "कलासेतु"),
                    List.of("Clay / Ceramic (unverified)"),
                    "Hand-thrown pottery (unverified)",
                    "Wipe gently with a soft dry or slightly damp cloth.",
                    "6913 (suggested, please verify)",
                    "Handicraft Pottery & Ceramics (suggested, please verify)",
                    7
            );
        }
        if (containsAny(text, "wood", "rosewood", "teak", "carv", "elephant", "furniture", "wooden")) {
            return new Template(
                    "Hand-Carved Wooden Decor Craft",
                    "हाथ से तराशा गया लकड़ी का शिल्प",
                    "Artisan hand-carved wooden decor item suited for corporate gifting and retail.",
                    "कॉर्पोरेट गिफ्टिंग और रिटेल के लिए हस्तनिर्मित लकड़ी का शिल्प।",
                    "Carved wooden piece produced by an Indian woodcraft artisan. Confirm wood species, finish, and exact weight before publishing.",
                    "भारतीय कारीगर द्वारा तराशा गया लकड़ी का शिल्प। प्रकाशित करने से पहले लकड़ी का प्रकार और वजन जांच लें।",
                    List.of("Hand-carved wooden decorative item", "Suitable for gifting and interior styling", "Confirm exact wood type and dimensions"),
                    List.of("हाथ से तराशा गया सजावटी शिल्प", "गिफ्टिंग और इंटीरियर के लिए उपयुक्त", "लकड़ी का प्रकार और आकार जांच लें"),
                    List.of("woodcraft", "hand-carved", "wooden-decor", "indian-woodcraft", "corporate-gift", "handmade", "b2b-craft", "kalasetu"),
                    List.of("लकड़ी-शिल्प", "हस्तनिर्मित", "नक्काशी", "गिफ्टिंग", "होम-डेकोर", "कारीगर", "भारतीय-शिल्प", "कलासेतु"),
                    List.of("Wood (unverified)"),
                    "Hand carving (unverified)",
                    "Keep away from moisture; polish gently with a dry cloth.",
                    "4420 (suggested, please verify)",
                    "Handicraft Wooden Articles (suggested, please verify)",
                    9
            );
        }
        if (containsAny(text, "brass", "dhokra", "metal", "copper", "bronze", "bell", "lamp", "diya")) {
            return new Template(
                    "Handcrafted Metalwork Artisan Piece",
                    "हस्तनिर्मित धातु शिल्प उत्पाद",
                    "Traditional handcrafted metalwork decor item created for galleries and B2B buyers.",
                    "गैलरी और थोक खरीदारों के लिए हस्तनिर्मित धातु का शिल्प।",
                    "Hand-formed metalwork crafted by an Indian metal artisan. Please verify metal composition, finish, and dimensions before publishing.",
                    "भारतीय कारीगर द्वारा तैयार हस्तनिर्मित धातु शिल्प। प्रकाशित करने से पहले धातु का प्रकार और आकार जांच लें।",
                    List.of("Handcrafted decorative metal item", "Strong heritage appeal for retail & export", "Verify metal alloy and weight before dispatch"),
                    List.of("हस्तनिर्मित सजावटी धातु शिल्प", "रिटेल और निर्यात के लिए उपयुक्त", "धातु और वजन की जांच करें"),
                    List.of("metalwork", "brass-craft", "dhokra", "handmade-metal", "indian-craft", "decor", "b2b-craft", "kalasetu"),
                    List.of("धातु-शिल्प", "पीतल", "हस्तनिर्मित", "सजावटी", "कारीगर", "भारतीय-शिल्प", "थोक", "कलासेतु"),
                    List.of("Metal / Brass (unverified)"),
                    "Traditional metal casting (unverified)",
                    "Wipe dry after handling; clean lightly with a soft cloth.",
                    "8306 (suggested, please verify)",
                    "Handicraft Metal Articles (suggested, please verify)",
                    12
            );
        }
        if (containsAny(text, "jewelry", "jewellery", "necklace", "earring", "bangle", "bracelet", "terracotta")) {
            return new Template(
                    "Handcrafted Artisan Jewelry Piece",
                    "हस्तनिर्मित कारीगर आभूषण",
                    "Lightweight handcrafted jewelry crafted by an Indian artisan collective.",
                    "भारतीय कारीगरों द्वारा तैयार हल्के और सुंदर हस्तनिर्मित आभूषण।",
                    "Hand-assembled artisan jewelry ideal for boutique retail and gifting. Verify exact materials, clasp type, and dimensions before publishing.",
                    "बुटीक और गिफ्टिंग के लिए हस्तनिर्मित आभूषण। प्रकाशित करने से पहले सामग्री और आकार की जांच करें।",
                    List.of("Handcrafted artisan fashion jewelry", "Suitable for boutiques and gift boxes", "Verify bead/metal material before listing"),
                    List.of("हाथ से बना कारीगर आभूषण", "बुटीक और गिफ्ट बॉक्स के लिए उपयुक्त", "सामग्री की सटीक जानकारी जांच लें"),
                    List.of("jewelry", "handmade-jewelry", "artisan-accessories", "necklace", "earrings", "indian-craft", "b2b-fashion", "kalasetu"),
                    List.of("आभूषण", "हस्तनिर्मित", "कारीगर", "फैशन", "बुटीक", "भारतीय-शिल्प", "थोक", "कलासेतु"),
                    List.of("Clay / Beads / Metal (unverified)"),
                    "Hand-assembled jewelry (unverified)",
                    "Store in a dry pouch; keep away from water and perfume.",
                    "7117 (suggested, please verify)",
                    "Imitation & Handicraft Jewelry (suggested, please verify)",
                    5
            );
        }
        return new Template(
                "Handcrafted Indian Artisan Product",
                "हस्तनिर्मित भारतीय शिल्प उत्पाद",
                "Authentic handmade product crafted by an independent Indian artisan unit.",
                "स्वतंत्र भारतीय कारीगर द्वारा बनाया गया हस्तनिर्मित उत्पाद।",
                "Artisan-crafted item prepared for B2B buyers. Please review material details, dimensions, and shipping timelines before publishing.",
                "B2B खरीदारों के लिए भारतीय कारीगर द्वारा तैयार हस्तनिर्मित उत्पाद। प्रकाशित करने से पहले सामग्री और आकार की जांच करें।",
                List.of("Handmade by an independent Indian artisan", "Direct B2B cluster sourcing", "Review specifications before publishing"),
                List.of("भारतीय कारीगर द्वारा हस्तनिर्मित", "सीधे क्लस्टर से थोक आपूर्ति", "प्रकाशित करने से पहले विवरण जांच लें"),
                List.of("handmade", "indian-craft", "artisan-made", "handicraft", "b2b-craft", "bulk-order", "gifting", "kalasetu"),
                List.of("हस्तनिर्मित", "भारतीय-शिल्प", "कारीगर", "थोक-ऑर्डर", "गिफ्टिंग", "कलासेतु", "हैंडमेड", "b2b"),
                List.of("Natural material (unverified)"),
                "Handmade craft (unverified)",
                "Handle with care and keep dry.",
                "9999 (suggested, please verify)",
                "Handicrafts & Artisanal Goods (suggested, please verify)",
                7
        );
    }

    private boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }

    private record Template(
            String titleEn,
            String titleHi,
            String shortDescEn,
            String shortDescHi,
            String longDescEn,
            String longDescHi,
            List<String> bulletsEn,
            List<String> bulletsHi,
            List<String> tagsEn,
            List<String> tagsHi,
            List<String> materials,
            String technique,
            String care,
            String hsnCode,
            String gemCategory,
            int productionDays
    ) {}
}
