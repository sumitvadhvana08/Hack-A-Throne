package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.PricingRequest;
import com.kalasetu.api.dto.ai.PricingResult;
import com.kalasetu.api.dto.ai.PricingResult.ComparableItemDto;
import com.kalasetu.api.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PricingEngineTest {

    private final PricingEngine engine = new PricingEngine();

    @Test
    void computesFloorMarginRangeAndBulkTiersCorrectly() {
        PricingRequest req = new PricingRequest(
                "pottery", "Blue Pottery Vase", "Glazed vase",
                List.of("quartz", "ceramic"), null, null,
                200.0, 5.0, 60.0, 50.0, 50.0, 40.0, 1
        );
        PricingEngine.CostCalculation costs = engine.computeCosts(req);
        // floor = 200 + 300 + 50 + 50 = 600, margin 40% = 240, priceWithMargin = 840
        assertThat(costs.floorCost()).isEqualTo(600.0);
        assertThat(costs.marginAmount()).isEqualTo(240.0);
        assertThat(costs.priceWithMargin()).isEqualTo(840.0);

        List<ComparableItemDto> comps = List.of(
                new ComparableItemDto("1", "Vase A", "pottery", "Jaipur", List.of("quartz"), 6, 1000, "B2B", 10, 85, "REF"),
                new ComparableItemDto("2", "Vase B", "pottery", "Jaipur", List.of("ceramic"), 7, 1200, "B2B", 12, 80, "REF"),
                new ComparableItemDto("3", "Vase C", "pottery", "Khurja", List.of("glazed"), 8, 1400, "B2B", 8, 70, "REF")
        );
        PricingEngine.BenchmarkStats stats = engine.computeStats(comps);
        assertThat(stats.medianPrice()).isEqualTo(1200.0);

        PricingResult result = engine.buildResult(
                costs, comps, stats, "standard", 10.0,
                "Good pricing.", "सही कीमत।", List.of("Add dimensions"), "gemini+benchmarks"
        );
        assertThat(result.suggestedPrice()).isGreaterThanOrEqualTo(costs.floorCost());
        assertThat(result.fairRangeMin()).isLessThan(result.suggestedPrice());
        assertThat(result.fairRangeMax()).isGreaterThan(result.suggestedPrice());
        assertThat(result.bulkTiers()).hasSize(3);
        assertThat(result.warnings()).isEmpty();
    }

    @Test
    void clampsExcessiveAdjustmentAndNeverDropsBelowFloor() {
        PricingRequest req = new PricingRequest(
                "wood", "Carved Box", "Box",
                List.of("wood"), null, null,
                500.0, 2.0, 50.0, 0.0, 0.0, 0.0, 1
        );
        PricingEngine.CostCalculation costs = engine.computeCosts(req);
        PricingEngine.BenchmarkStats emptyStats = engine.computeStats(List.of());

        PricingResult low = engine.buildResult(costs, List.of(), emptyStats, "basic", -80.0, "r", "r", List.of(), "benchmarks_only");
        assertThat(low.suggestedPrice()).isEqualTo(costs.floorCost());
        assertThat(low.warnings()).anyMatch(w -> w.contains("Limited market data"));

        PricingResult high = engine.buildResult(costs, List.of(), emptyStats, "premium", 200.0, "r", "r", List.of(), "benchmarks_only");
        // Clamped to +25% => 600 * 1.25 = 750
        assertThat(high.suggestedPrice()).isEqualTo(750.0);
    }

    @Test
    void handlesZeroMaterialsAndWarnsWhenFloorIsZero() {
        PricingRequest req = new PricingRequest(
                "jewelry", "Sample", "Sample",
                List.of(), null, null,
                0.0, 0.0, 0.0, 0.0, 0.0, 20.0, 1
        );
        PricingEngine.CostCalculation costs = engine.computeCosts(req);
        PricingResult result = engine.buildResult(
                costs, List.of(), engine.computeStats(List.of()), "standard", 0.0, "r", "r", List.of(), "fallback_simulated"
        );
        assertThat(result.floorCost()).isEqualTo(0.0);
        assertThat(result.warnings()).hasSize(2);
    }

    @Test
    void rejectsHugeMarginOrNegativeCosts() {
        PricingRequest badMargin = new PricingRequest(
                "textile", "Saree", "Desc",
                List.of("silk"), null, null,
                100.0, 1.0, 50.0, 10.0, 10.0, 500.0, 1
        );
        assertThatThrownBy(() -> engine.computeCosts(badMargin)).isInstanceOf(BadRequestException.class);

        PricingRequest negative = new PricingRequest(
                "textile", "Saree", "Desc",
                List.of("silk"), null, null,
                -5.0, 1.0, 50.0, 10.0, 10.0, 20.0, 1
        );
        assertThatThrownBy(() -> engine.computeCosts(negative)).isInstanceOf(BadRequestException.class);
    }
}
