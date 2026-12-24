package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.PricingRequest;
import com.kalasetu.api.dto.ai.PricingResult;

/**
 * Abstraction for AI-assisted smart pricing backed by deterministic PricingEngine and MySQL benchmarks.
 */
public interface PricingAiService {

    PricingResult suggestPrice(PricingRequest request);
}
