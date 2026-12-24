package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.dto.ai.CatalogResult;
import com.kalasetu.api.dto.ai.CatalogResult.LocalizedListing;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Parses, validates, and sanitizes Gemini JSON output for catalog listings:
 * - enforces title <= 80 chars, shortDescription <= 160 chars
 * - ensures bullets count in [3, 6] and tags count in [8, 12]
 * - strips unsupported certification/purity claims unless stated by the artisan
 * - labels HSN code and GeM category as suggested/please verify
 */
@Component
@RequiredArgsConstructor
public class CatalogPostProcessor {

    public static final int MAX_TITLE_LEN = 80;
    public static final int MAX_SHORT_DESC_LEN = 160;
    public static final int MIN_BULLETS = 3;
    public static final int MAX_BULLETS = 6;
    public static final int MIN_TAGS = 8;
    public static final int MAX_TAGS = 12;

    private static final List<String> BANNED_CLAIMS = List.of(
            "gi tag",
            "gi-tagged",
            "gi certified",
            "geographical indication",
            "organic",
            "pure silk",
            "handloom mark",
            "eco-certified",
            "iso certified",
            "government certified",
            "100% pure"
    );

    private static final List<String> DEFAULT_EN_TAGS = List.of(
            "handmade", "indian-craft", "artisan-made", "kalasetu",
            "b2b-handicraft", "cluster-craft", "wholesale-craft", "ethical-sourcing"
    );

    private static final List<String> DEFAULT_HI_TAGS = List.of(
            "हस्तनिर्मित", "भारतीय-शिल्प", "कारीगर", "कलासेतु",
            "हैंडमेड", "थोक-शिल्प", "ग्रामीण-शिल्प", "b2b-craft"
    );

    private final ObjectMapper objectMapper;

    public CatalogResult parseAndValidate(String rawModelText, String sourceText, String dataOrigin) {
        String cleanedJson = stripMarkdownFences(rawModelText);
        JsonNode root;
        try {
            root = objectMapper.readTree(cleanedJson);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Malformed JSON from AI model.", ex);
        }
        if (root == null || !root.isObject() || (!root.has("en") && !root.has("hi"))) {
            throw new IllegalArgumentException("AI JSON missing required en/hi catalog sections.");
        }

        String normalizedSource = (sourceText == null ? "" : sourceText).toLowerCase(Locale.ROOT);

        LocalizedListing en = parseLocalized(root.path("en"), normalizedSource, false);
        LocalizedListing hi = parseLocalized(root.path("hi"), normalizedSource, true);

        if (en.title().isBlank()) {
            throw new IllegalArgumentException("AI catalog missing English title.");
        }
        if (hi.title().isBlank()) {
            hi = new LocalizedListing(en.title(), hi.shortDescription(), hi.longDescription(), hi.bullets(), hi.tags());
        }

        List<String> materials = parseStringList(root.path("materials"), normalizedSource, 1, 8, List.of("unverified"));
        String color = cleanField(root.path("color").asText(""), normalizedSource, "unverified");
        String technique = cleanField(root.path("technique").asText(""), normalizedSource, "unverified");
        String dimensions = cleanField(root.path("suggestedDimensions").asText(""), normalizedSource, "unverified");
        String care = cleanField(root.path("careInstructions").asText(""), normalizedSource, "Handle gently and store in a dry place.");
        String hsn = ensureSuggestedLabel(root.path("hsnCode").asText("9999"));
        String gem = ensureSuggestedLabel(root.path("gemCategory").asText("Handicrafts & Artisanal Goods"));
        int prodDays = root.path("productionDaysEstimate").asInt(7);
        if (prodDays < 1 || prodDays > 180) {
            prodDays = 7;
        }

        return new CatalogResult(
                en, hi, materials, color, technique, dimensions, care, hsn, gem, prodDays, dataOrigin
        );
    }

    public CatalogResult sanitize(CatalogResult raw, String sourceText, String dataOrigin) {
        String normalizedSource = (sourceText == null ? "" : sourceText).toLowerCase(Locale.ROOT);
        LocalizedListing en = sanitizeListing(raw.en(), normalizedSource, false);
        LocalizedListing hi = sanitizeListing(raw.hi(), normalizedSource, true);
        return new CatalogResult(
                en,
                hi,
                raw.materials() == null || raw.materials().isEmpty() ? List.of("unverified") : raw.materials(),
                cleanField(raw.color(), normalizedSource, "unverified"),
                cleanField(raw.technique(), normalizedSource, "unverified"),
                cleanField(raw.suggestedDimensions(), normalizedSource, "unverified"),
                cleanField(raw.careInstructions(), normalizedSource, "Handle gently and store in a dry place."),
                ensureSuggestedLabel(raw.hsnCode()),
                ensureSuggestedLabel(raw.gemCategory()),
                raw.productionDaysEstimate() == null || raw.productionDaysEstimate() < 1 ? 7 : Math.min(180, raw.productionDaysEstimate()),
                dataOrigin
        );
    }

    private LocalizedListing parseLocalized(JsonNode node, String normalizedSource, boolean isHindi) {
        String title = truncate(stripUnsupportedClaims(node.path("title").asText("").trim(), normalizedSource), MAX_TITLE_LEN);
        String shortDesc = truncate(stripUnsupportedClaims(node.path("shortDescription").asText("").trim(), normalizedSource), MAX_SHORT_DESC_LEN);
        String longDesc = stripUnsupportedClaims(node.path("longDescription").asText("").trim(), normalizedSource);
        if (shortDesc.isBlank() && !longDesc.isBlank()) {
            shortDesc = truncate(longDesc, MAX_SHORT_DESC_LEN);
        }
        if (longDesc.isBlank() && !shortDesc.isBlank()) {
            longDesc = shortDesc;
        }

        List<String> defaultBullets = isHindi
                ? List.of("भारतीय कारीगर द्वारा हस्तनिर्मित", "सीधे क्लस्टर से थोक आपूर्ति", "शिपिंग से पहले गुणवत्ता जांच")
                : List.of("Handcrafted by an Indian artisan", "Direct B2B sourcing from craft cluster", "Quality checked before dispatch");

        List<String> bullets = parseStringList(node.path("bullets"), normalizedSource, MIN_BULLETS, MAX_BULLETS, defaultBullets);
        List<String> tags = parseTags(node.path("tags"), normalizedSource, isHindi ? DEFAULT_HI_TAGS : DEFAULT_EN_TAGS);

        return new LocalizedListing(title, shortDesc, longDesc, bullets, tags);
    }

    private LocalizedListing sanitizeListing(LocalizedListing src, String normalizedSource, boolean isHindi) {
        String title = truncate(stripUnsupportedClaims(nonNull(src.title()), normalizedSource), MAX_TITLE_LEN);
        String shortDesc = truncate(stripUnsupportedClaims(nonNull(src.shortDescription()), normalizedSource), MAX_SHORT_DESC_LEN);
        String longDesc = stripUnsupportedClaims(nonNull(src.longDescription()), normalizedSource);

        List<String> defaultBullets = isHindi
                ? List.of("भारतीय कारीगर द्वारा हस्तनिर्मित", "सीधे क्लस्टर से थोक आपूर्ति", "शिपिंग से पहले गुणवत्ता जांच")
                : List.of("Handcrafted by an Indian artisan", "Direct B2B sourcing from craft cluster", "Quality checked before dispatch");

        List<String> bullets = clampList(src.bullets(), normalizedSource, MIN_BULLETS, MAX_BULLETS, defaultBullets);
        List<String> tags = clampTags(src.tags(), normalizedSource, isHindi ? DEFAULT_HI_TAGS : DEFAULT_EN_TAGS);
        return new LocalizedListing(title, shortDesc, longDesc, bullets, tags);
    }

    private List<String> parseStringList(JsonNode arrayNode, String normalizedSource, int min, int max, List<String> defaults) {
        List<String> items = new ArrayList<>();
        if (arrayNode != null && arrayNode.isArray()) {
            for (JsonNode item : arrayNode) {
                String cleaned = stripUnsupportedClaims(item.asText("").trim(), normalizedSource);
                if (!cleaned.isBlank()) {
                    items.add(cleaned);
                }
            }
        }
        return clampList(items, normalizedSource, min, max, defaults);
    }

    private List<String> clampList(List<String> input, String normalizedSource, int min, int max, List<String> defaults) {
        List<String> out = new ArrayList<>();
        if (input != null) {
            for (String item : input) {
                String cleaned = stripUnsupportedClaims(nonNull(item).trim(), normalizedSource);
                if (!cleaned.isBlank()) {
                    out.add(cleaned);
                }
                if (out.size() >= max) break;
            }
        }
        int idx = 0;
        while (out.size() < min && idx < defaults.size()) {
            String candidate = defaults.get(idx++);
            if (!out.contains(candidate)) {
                out.add(candidate);
            }
        }
        return out;
    }

    private List<String> parseTags(JsonNode arrayNode, String normalizedSource, List<String> defaults) {
        List<String> raw = new ArrayList<>();
        if (arrayNode != null && arrayNode.isArray()) {
            for (JsonNode n : arrayNode) {
                raw.add(n.asText(""));
            }
        }
        return clampTags(raw, normalizedSource, defaults);
    }

    private List<String> clampTags(List<String> input, String normalizedSource, List<String> defaults) {
        LinkedHashSet<String> set = new LinkedHashSet<>();
        if (input != null) {
            for (String t : input) {
                String cleaned = stripUnsupportedClaims(nonNull(t).trim().toLowerCase(Locale.ROOT), normalizedSource)
                        .replaceAll("\\s+", "-");
                if (!cleaned.isBlank()) {
                    set.add(cleaned);
                }
                if (set.size() >= MAX_TAGS) break;
            }
        }
        for (String fallback : defaults) {
            if (set.size() >= MIN_TAGS) break;
            set.add(fallback);
        }
        return new ArrayList<>(set);
    }

    public String stripUnsupportedClaims(String text, String normalizedSource) {
        if (text == null || text.isBlank()) return "";
        String result = text;
        for (String claim : BANNED_CLAIMS) {
            if (!normalizedSource.contains(claim)) {
                Pattern p = Pattern.compile("(?i)\\b" + Pattern.quote(claim) + "\\b");
                result = p.matcher(result).replaceAll("").trim();
            }
        }
        return result.replaceAll("\\s{2,}", " ").replaceAll("\\s+([,.])", "$1").trim();
    }

    private String stripMarkdownFences(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    private String cleanField(String value, String normalizedSource, String fallback) {
        String cleaned = stripUnsupportedClaims(nonNull(value).trim(), normalizedSource);
        return cleaned.isBlank() ? fallback : cleaned;
    }

    private String ensureSuggestedLabel(String value) {
        String trimmed = nonNull(value).trim();
        if (trimmed.isBlank()) {
            trimmed = "Handicrafts (unverified)";
        }
        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.contains("suggested") || lower.contains("verify")) {
            return trimmed;
        }
        return trimmed + " (suggested, please verify)";
    }

    private String truncate(String text, int maxLen) {
        if (text == null) return "";
        if (text.length() <= maxLen) return text;
        return text.substring(0, maxLen).trim();
    }

    private String nonNull(String s) {
        return s == null ? "" : s;
    }
}
