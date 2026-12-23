package com.kalasetu.api.service;

import com.kalasetu.api.entity.ComparableMarketItem;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.repository.ComparableMarketItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PricingService {

    private final ComparableMarketItemRepository comparableRepository;
    private final MarketplaceDtoMapper mapper;

    @Transactional(readOnly = true)
    public Map<String, Object> calculateFairPrice(Map<String, Object> req) {
        CraftCategory category = CraftCategory.valueOf(
                String.valueOf(req.getOrDefault("category", "pottery")).trim().toLowerCase()
        );
        double rawMaterial = toDouble(req.get("rawMaterialCost"), 180);
        double laborHours = toDouble(req.get("laborHours"), 6);
        double hourlyRate = toDouble(req.get("hourlyLaborRate"), 60);
        double packaging = toDouble(req.get("packagingCost"), 50);
        double transport = toDouble(req.get("transportCost"), 40);
        double desiredMarginPct = toDouble(req.get("desiredMarginPct"), 35);

        double laborCost = laborHours * hourlyRate;
        double baseFloor = rawMaterial + laborCost + packaging + transport;

        List<ComparableMarketItem> comparables = comparableRepository.findByCategory(category);
        double avgTrend = comparables.stream()
                .mapToDouble(c -> c.getDemandTrendPct().doubleValue())
                .average()
                .orElse(8.0);

        double fairMargin = baseFloor * (desiredMarginPct / 100.0);
        double trendBoost = (baseFloor + fairMargin) * (Math.min(avgTrend, 15.0) / 100.0);
        int suggested = (int) Math.round((baseFloor + fairMargin + trendBoost) / 10.0) * 10;
        int minRange = (int) Math.round(suggested * 0.88);
        int maxRange = (int) Math.round(suggested * 1.14);

        List<Map<String, Object>> compDtos = comparables.stream().map(c -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", String.valueOf(c.getId()));
            m.put("title", c.getTitle());
            m.put("category", c.getCategory().name());
            m.put("origin", c.getOrigin());
            m.put("materialKeywords", mapper.fromJsonList(c.getMaterialKeywordsJson()));
            m.put("laborHours", c.getLaborHours());
            m.put("price", c.getPrice());
            m.put("channel", c.getChannel());
            m.put("demandTrendPct", c.getDemandTrendPct());
            m.put("datasetTag", "SIMULATED_SEED_DATA");
            m.put("similarityScore", 82);
            return m;
        }).toList();

        List<Map<String, Object>> bulkTiers = List.of(
                Map.of("minQty", 10, "unitPrice", Math.round(suggested * 0.94), "discountPct", 6),
                Map.of("minQty", 25, "unitPrice", Math.round(suggested * 0.88), "discountPct", 12),
                Map.of("minQty", 50, "unitPrice", Math.round(suggested * 0.82), "discountPct", 18)
        );

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("suggestedPrice", suggested);
        resp.put("fairRangeMin", minRange);
        resp.put("fairRangeMax", maxRange);
        resp.put("trendAdjustmentPct", BigDecimal.valueOf(avgTrend).setScale(1, RoundingMode.HALF_UP));
        resp.put("baseFloorCost", Math.round(baseFloor));
        resp.put("marginPct", desiredMarginPct);
        resp.put("breakdown", Map.of(
                "rawMaterial", Math.round(rawMaterial),
                "labor", Math.round(laborCost),
                "packaging", Math.round(packaging),
                "transport", Math.round(transport),
                "fairMargin", Math.round(fairMargin)
        ));
        resp.put("bulkTiers", bulkTiers);
        resp.put("comparables", compDtos);
        resp.put("reasonText", "Computed from material cost, fair labor wage, packaging, transport, and cluster demand benchmarks.");
        resp.put("datasetLabel", "SIMULATED_SEED_DATA");
        resp.put("aiReasoningUsed", false);
        return resp;
    }

    private double toDouble(Object o, double fallback) {
        if (o instanceof Number n) return n.doubleValue();
        try { return o != null ? Double.parseDouble(o.toString()) : fallback; } catch (Exception e) { return fallback; }
    }
}
