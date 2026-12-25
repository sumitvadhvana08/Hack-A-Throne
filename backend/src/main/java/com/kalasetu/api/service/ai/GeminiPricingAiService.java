package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.dto.ai.PricingRequest;
import com.kalasetu.api.dto.ai.PricingResult;
import com.kalasetu.api.dto.ai.PricingResult.ComparableItemDto;
import com.kalasetu.api.entity.ComparableMarketItem;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.repository.ComparableMarketItemRepository;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Combines deterministic PricingEngine math, MySQL comparable_market_items benchmarks,
 * and optional Gemini structured output for tier, clamped adjustment (-15..+25%), EN/HI reasons, and tips.
 */
@Slf4j
@Service
public class GeminiPricingAiService implements PricingAiService {

    private final PricingEngine pricingEngine;
    private final ComparableMarketItemRepository comparableRepository;
    private final MarketplaceDtoMapper dtoMapper;
    private final AiProperties aiProperties;
    private final PromptLoader promptLoader;
    private final ObjectMapper objectMapper;
    private final ChatClient chatClient;

    public GeminiPricingAiService(
            PricingEngine pricingEngine,
            ComparableMarketItemRepository comparableRepository,
            MarketplaceDtoMapper dtoMapper,
            AiProperties aiProperties,
            PromptLoader promptLoader,
            ObjectMapper objectMapper,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider
    ) {
        this.pricingEngine = pricingEngine;
        this.comparableRepository = comparableRepository;
        this.dtoMapper = dtoMapper;
        this.aiProperties = aiProperties;
        this.promptLoader = promptLoader;
        this.objectMapper = objectMapper;
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        this.chatClient = builder != null ? builder.build() : null;
    }

    @Override
    @Transactional(readOnly = true)
    public PricingResult suggestPrice(PricingRequest request) {
        CraftCategory category = parseCategory(request.category());
        PricingEngine.CostCalculation costs = pricingEngine.computeCosts(request);

        List<ComparableMarketItem> allInCategory = comparableRepository.findByCategory(category);
        List<ComparableItemDto> topComparables = rankAndLimit(allInCategory, request, 5);
        PricingEngine.BenchmarkStats stats = pricingEngine.computeStats(topComparables);

        String fallbackOrigin = stats.count() > 0 ? "benchmarks_only" : "fallback_simulated";
        double defaultTrendAdj = pricingEngine.clamp(stats.avgTrendPct() * 0.5, 0.0, 12.0);
        String defaultReasonEn = "Calculated from your total production cost (Rs " + Math.round(costs.floorCost())
                + "), desired margin (" + Math.round(costs.marginPct()) + "%), and "
                + stats.count() + " reference benchmark items in the " + category.name() + " category.";
        String defaultReasonHi = "यह कीमत आपकी कुल लागत (₹" + Math.round(costs.floorCost())
                + "), अपेक्षित मार्जिन (" + Math.round(costs.marginPct()) + "%), और "
                + stats.count() + " संदर्भ बाजार उदाहरणों के आधार पर निकाली गई है।";
        List<String> defaultTips = List.of(
                "Add clear product dimensions and weight to attract serious B2B buyers.",
                "Offer protective bulk packaging details to justify wholesale pricing.",
                "Use bright, accurate photos that show true craft colors and texture."
        );

        if (!aiProperties.isConfigured() || chatClient == null) {
            return pricingEngine.buildResult(
                    costs, topComparables, stats,
                    "standard", defaultTrendAdj,
                    defaultReasonEn, defaultReasonHi, defaultTips, fallbackOrigin
            );
        }

        String materialsText = request.materials() == null ? "" : String.join(", ", request.materials());
        Map<String, String> vars = new java.util.LinkedHashMap<>();
        vars.put("category", category.name());
        vars.put("title", safe(request.titleEn()));
        vars.put("description", safe(request.descriptionEn()));
        vars.put("materials", materialsText);
        vars.put("floorCost", String.valueOf(Math.round(costs.floorCost())));
        vars.put("priceWithMargin", String.valueOf(Math.round(costs.priceWithMargin())));
        vars.put("comparableCount", String.valueOf(stats.count()));
        vars.put("minPrice", String.valueOf(Math.round(stats.minPrice())));
        vars.put("medianPrice", String.valueOf(Math.round(stats.medianPrice())));
        vars.put("maxPrice", String.valueOf(Math.round(stats.maxPrice())));
        vars.put("marketTrendPct", String.valueOf(stats.avgTrendPct()));
        String prompt = promptLoader.load("pricing_reason.txt", vars);

        int maxAttempts = 1 + Math.max(0, Math.min(1, aiProperties.getMaxRetries()));
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                final String finalPrompt = attempt == 1
                        ? prompt
                        : prompt + "\n\nIMPORTANT: Return ONLY valid JSON matching the exact schema.";

                long callStart = System.currentTimeMillis();
                log.info(">>> [GEMINI CALL] feature=pricing model={} attempt={}/{} category={} floorCost={} comparables={}",
                        aiProperties.getTextModel(), attempt, maxAttempts, category.name(), Math.round(costs.floorCost()), stats.count());

                String raw = chatClient.prompt()
                        .user(finalPrompt)
                        .call()
                        .content();

                log.info("<<< [GEMINI RESPONSE] feature=pricing model={} attempt={}/{} durationMs={} response={}",
                        aiProperties.getTextModel(), attempt, maxAttempts, System.currentTimeMillis() - callStart, preview(raw));
                JsonNode node = parseJson(raw);
                String tier = node.path("qualityTier").asText("standard");
                double adj = node.path("adjustmentPct").asDouble(defaultTrendAdj);
                String reasonEn = node.path("reasonEn").asText(defaultReasonEn).trim();
                String reasonHi = node.path("reasonHi").asText(defaultReasonHi).trim();
                if (reasonEn.isBlank()) reasonEn = defaultReasonEn;
                if (reasonHi.isBlank()) reasonHi = defaultReasonHi;

                List<String> tips = new ArrayList<>();
                if (node.path("tips").isArray()) {
                    for (JsonNode t : node.path("tips")) {
                        String s = t.asText("").trim();
                        if (!s.isBlank()) tips.add(s);
                        if (tips.size() >= 3) break;
                    }
                }
                if (tips.isEmpty()) tips = defaultTips;

                aiProperties.setLastCallStatus("200_ok");
                return pricingEngine.buildResult(
                        costs, topComparables, stats,
                        tier, adj, reasonEn, reasonHi, tips,
                        "gemini+benchmarks"
                );
            } catch (Exception ex) {
                aiProperties.setLastCallStatus("error_" + ex.getClass().getSimpleName());
                log.warn("Gemini pricing analysis failed on attempt {}/{}: {}", attempt, maxAttempts, ex.getClass().getSimpleName());
            }
        }

        return pricingEngine.buildResult(
                costs, topComparables, stats,
                "standard", defaultTrendAdj,
                defaultReasonEn, defaultReasonHi, defaultTips, fallbackOrigin
        );
    }

    private List<ComparableItemDto> rankAndLimit(List<ComparableMarketItem> items, PricingRequest request, int limit) {
        Set<String> queryTokens = buildTokens(request);
        return items.stream()
                .map(item -> {
                    List<String> keywords = dtoMapper.fromJsonList(item.getMaterialKeywordsJson());
                    int score = computeOverlapScore(queryTokens, keywords, item.getTitle());
                    return new ComparableItemDto(
                            String.valueOf(item.getId()),
                            item.getTitle(),
                            item.getCategory().name(),
                            item.getOrigin(),
                            keywords,
                            item.getLaborHours().doubleValue(),
                            item.getPrice().doubleValue(),
                            item.getChannel(),
                            item.getDemandTrendPct().doubleValue(),
                            score,
                            "CURATED_SAMPLE_DATA"
                    );
                })
                .sorted(Comparator.comparingInt(ComparableItemDto::similarityScore).reversed())
                .limit(limit)
                .toList();
    }

    private Set<String> buildTokens(PricingRequest request) {
        Set<String> tokens = new HashSet<>();
        if (request.materials() != null) {
            for (String m : request.materials()) {
                addWords(tokens, m);
            }
        }
        addWords(tokens, request.titleEn());
        addWords(tokens, request.descriptionEn());
        return tokens;
    }

    private void addWords(Set<String> tokens, String text) {
        if (text == null || text.isBlank()) return;
        for (String w : text.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) {
            if (w.length() >= 3) tokens.add(w);
        }
    }

    private int computeOverlapScore(Set<String> queryTokens, List<String> keywords, String title) {
        if (queryTokens.isEmpty()) return 70;
        Set<String> itemTokens = new HashSet<>();
        for (String k : keywords) addWords(itemTokens, k);
        addWords(itemTokens, title);
        int matches = 0;
        for (String t : queryTokens) {
            if (itemTokens.contains(t)) matches++;
        }
        return Math.min(99, 55 + (matches * 12));
    }

    private CraftCategory parseCategory(String raw) {
        try {
            return CraftCategory.valueOf(raw.trim().toLowerCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new BadRequestException("Unsupported category: " + raw + ". Use textile, pottery, metalwork, wood, or jewelry.");
        }
    }

    private JsonNode parseJson(String raw) throws Exception {
        String s = raw == null ? "" : raw.trim();
        if (s.startsWith("```")) {
            int nl = s.indexOf('\n');
            if (nl > 0) s = s.substring(nl + 1);
            if (s.endsWith("```")) s = s.substring(0, s.length() - 3);
        }
        return objectMapper.readTree(s.trim());
    }

    private String safe(String s) {
        return s == null ? "" : s.trim();
    }

    private String preview(String raw) {
        if (raw == null) return "null";
        String clean = raw.replaceAll("\\s+", " ").trim();
        return clean.length() > 350 ? clean.substring(0, 350) + "..." : clean;
    }
}
