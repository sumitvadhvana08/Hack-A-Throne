package com.kalasetu.api.service;

import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic keyword-based fallback implementation for Buyer AI Search & Translate.
 * Safe when GEMINI_API_KEY is not configured; never crashes and never logs raw prompts.
 */
@Service
@RequiredArgsConstructor
public class DefaultBuyerAiService implements BuyerAiService {

    private static final Pattern PRICE_PATTERN = Pattern.compile("(?:under|below|less than|<=?)\\s*(?:rs\\.?|inr|₹)?\\s*(\\d+(?:,\\d+)?)", Pattern.CASE_INSENSITIVE);
    private static final Pattern MOQ_PATTERN = Pattern.compile("(?:moq|qty|quantity|min)\\s*(?:under|<=?)?\\s*(\\d+)", Pattern.CASE_INSENSITIVE);

    private final ProductRepository productRepository;
    private final SelfDealingPolicy selfDealingPolicy;

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> buyerSearch(String rawQuery) {
        return buyerSearch(rawQuery, null);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> buyerSearch(String rawQuery, Long excludeOwnerUserId) {
        String q = rawQuery == null ? "" : rawQuery.trim();
        String lower = q.toLowerCase();

        String suggestedCategory = detectCategory(lower);
        Integer suggestedMaxPrice = extractNumber(PRICE_PATTERN, lower);
        Integer suggestedMaxMoq = extractNumber(MOQ_PATTERN, lower);

        List<String> keywords = Arrays.stream(lower.split("[^a-z0-9]+"))
                .filter(w -> w.length() >= 3 && !List.of("under", "below", "less", "than", "with", "for", "and", "the", "inr").contains(w))
                .toList();

        List<String> matchedIds = new ArrayList<>();
        for (Product p : productRepository.findByPublishedTrueOrderByCreatedAtDesc()) {
            if (!p.isModerated()) continue;
            if (excludeOwnerUserId != null && selfDealingPolicy.isOwnProduct(excludeOwnerUserId, p)) continue;
            if (!"all".equals(suggestedCategory) && !p.getCategory().name().equals(suggestedCategory)) continue;
            if (suggestedMaxPrice != null && p.getPrice().compareTo(BigDecimal.valueOf(suggestedMaxPrice)) > 0) continue;
            if (suggestedMaxMoq != null && p.getMoq() > suggestedMaxMoq) continue;

            if (keywords.isEmpty() || matchesAnyKeyword(p, keywords)) {
                matchedIds.add(String.valueOf(p.getId()));
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("query", q);
        result.put("interpretedIntent", buildIntent(suggestedCategory, suggestedMaxPrice, suggestedMaxMoq));
        result.put("suggestedCategory", suggestedCategory);
        result.put("suggestedMaxPrice", suggestedMaxPrice);
        result.put("suggestedMaxMoq", suggestedMaxMoq);
        result.put("keywords", keywords);
        result.put("matchedProductIds", matchedIds);
        result.put("aiUsed", false);
        return result;
    }

    @Override
    public Map<String, Object> translate(String text, String targetLanguage) {
        String lang = (targetLanguage == null || targetLanguage.isBlank()) ? "en" : targetLanguage.trim().toLowerCase();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("translatedText", text);
        out.put("targetLanguage", lang);
        out.put("aiUsed", false);
        return out;
    }

    private String detectCategory(String lower) {
        if (lower.contains("silk") || lower.contains("saree") || lower.contains("shawl") || lower.contains("textile") || lower.contains("handloom")) {
            return CraftCategory.textile.name();
        }
        if (lower.contains("pottery") || lower.contains("vase") || lower.contains("ceramic") || lower.contains("clay")) {
            return CraftCategory.pottery.name();
        }
        if (lower.contains("brass") || lower.contains("dhokra") || lower.contains("metal") || lower.contains("lamp")) {
            return CraftCategory.metalwork.name();
        }
        if (lower.contains("wood") || lower.contains("rosewood") || lower.contains("elephant") || lower.contains("carving")) {
            return CraftCategory.wood.name();
        }
        if (lower.contains("jewelry") || lower.contains("jewellery") || lower.contains("necklace") || lower.contains("terracotta")) {
            return CraftCategory.jewelry.name();
        }
        return "all";
    }

    private Integer extractNumber(Pattern pattern, String input) {
        Matcher m = pattern.matcher(input);
        if (m.find()) {
            try {
                return Integer.parseInt(m.group(1).replace(",", ""));
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private boolean matchesAnyKeyword(Product p, List<String> keywords) {
        String haystack = (p.getTitleEn() + " " + p.getCluster() + " " + p.getCategory().name() + " " + (p.getTagsJson() != null ? p.getTagsJson() : "")).toLowerCase();
        for (String kw : keywords) {
            if (haystack.contains(kw)) return true;
        }
        return false;
    }

    private String buildIntent(String category, Integer maxPrice, Integer maxMoq) {
        StringBuilder sb = new StringBuilder("Showing ");
        sb.append("all".equals(category) ? "handmade crafts" : category + " crafts");
        if (maxPrice != null) sb.append(" under ₹").append(maxPrice);
        if (maxMoq != null) sb.append(" with MOQ ≤ ").append(maxMoq);
        return sb.toString();
    }
}
