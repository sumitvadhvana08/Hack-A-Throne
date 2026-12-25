package com.kalasetu.api.controller;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.VerifiedStatus;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.service.AdminMetricsService;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminMetricsService adminMetricsService;
    private final ArtisanRepository artisanRepository;
    private final ProductRepository productRepository;
    private final MarketplaceDtoMapper mapper;

    @GetMapping("/metrics")
    public ResponseEntity<Map<String, Object>> metrics() {
        return ResponseEntity.ok(adminMetricsService.getMetrics());
    }

    @PatchMapping("/artisans/{id}/verify")
    @Transactional
    public ResponseEntity<Map<String, Object>> verifyArtisan(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        Artisan artisan = artisanRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Artisan not found."));
        if (body.get("verifiedStatus") instanceof String status) {
            try {
                artisan.setVerifiedStatus(VerifiedStatus.valueOf(status.trim().toLowerCase(Locale.ROOT)));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("verifiedStatus must be verified, pending, or standard.");
            }
        }
        if (body.get("verifiedGI") instanceof Boolean gi) {
            artisan.setVerifiedGI(gi);
        }
        Artisan saved = artisanRepository.save(artisan);
        return ResponseEntity.ok(Map.of("artisan", mapper.toArtisanDto(saved)));
    }

    @PatchMapping("/products/{id}/moderate")
    @Transactional
    public ResponseEntity<Map<String, Object>> moderateProduct(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (!(body.get("moderated") instanceof Boolean moderated)) {
            throw new BadRequestException("Boolean field 'moderated' is required.");
        }
        product.setModerated(moderated);
        Product saved = productRepository.save(product);
        return ResponseEntity.ok(Map.of("product", mapper.toProductDto(saved)));
    }
}
