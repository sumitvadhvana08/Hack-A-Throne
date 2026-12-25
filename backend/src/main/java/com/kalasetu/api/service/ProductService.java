package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.ProductStatus;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final ArtisanRepository artisanRepository;
    private final BuyerProfileRepository buyerProfileRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final BuyerInquiryRepository buyerInquiryRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final MarketplaceDtoMapper mapper;
    private final RealtimeEventService realtimeEventService;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listProducts(String category, Long artisanId, boolean publishedOnly) {
        return listProducts(category, artisanId, publishedOnly, null);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listProducts(String category, Long artisanId, boolean publishedOnly, Long viewerUserId) {
        List<Product> products;
        if (artisanId != null) {
            products = productRepository.findByArtisanIdAndDeletedAtIsNullOrderByCreatedAtDesc(artisanId);
        } else if (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category)) {
            CraftCategory cat = CraftCategory.valueOf(category.trim().toLowerCase());
            products = publishedOnly
                    ? productRepository.findByCategoryAndPublishedTrueAndDeletedAtIsNullOrderByCreatedAtDesc(cat)
                    : productRepository.findByCategoryAndDeletedAtIsNullOrderByCreatedAtDesc(cat);
        } else {
            products = publishedOnly
                    ? productRepository.findByPublishedTrueAndDeletedAtIsNullOrderByCreatedAtDesc()
                    : productRepository.findByDeletedAtIsNullOrderByCreatedAtDesc();
        }
        return products.stream().map(p -> mapper.toProductDto(p, viewerUserId)).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> searchPublicProducts(
            String category,
            Long artisanId,
            String search,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer maxMoq,
            String sort,
            int page,
            int size
    ) {
        return searchPublicProducts(category, artisanId, search, minPrice, maxPrice, maxMoq, sort, page, size, null);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> searchPublicProducts(
            String category,
            Long artisanId,
            String search,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer maxMoq,
            String sort,
            int page,
            int size,
            Long excludeOwnerUserId
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);

        Sort sortSpec = switch (sort == null ? "newest" : sort.trim().toLowerCase()) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "moq_asc" -> Sort.by(Sort.Direction.ASC, "moq");
            case "popular" -> Sort.by(Sort.Direction.DESC, "views");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
        Pageable pageable = PageRequest.of(safePage, safeSize, sortSpec);

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("published")));
            predicates.add(cb.isTrue(root.get("moderated")));
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category)) {
                try {
                    CraftCategory cat = CraftCategory.valueOf(category.trim().toLowerCase());
                    predicates.add(cb.equal(root.get("category"), cat));
                } catch (IllegalArgumentException ex) {
                    throw new BadRequestException("Invalid craft category: " + category);
                }
            }
            if (artisanId != null) {
                predicates.add(cb.equal(root.get("artisan").get("id"), artisanId));
            }
            if (excludeOwnerUserId != null) {
                predicates.add(cb.or(
                        cb.isNull(root.get("artisan").get("user")),
                        cb.notEqual(root.get("artisan").get("user").get("id"), excludeOwnerUserId)
                ));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }
            if (maxMoq != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("moq"), maxMoq));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("titleEn")), pattern),
                        cb.like(cb.lower(root.get("titleHi")), pattern),
                        cb.like(cb.lower(root.get("cluster")), pattern),
                        cb.like(cb.lower(root.get("artisanName")), pattern),
                        cb.like(cb.lower(root.get("tagsJson")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Product> result = productRepository.findAll(spec, pageable);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("products", result.getContent().stream().map(p -> mapper.toProductDto(p, excludeOwnerUserId)).toList());
        response.put("page", result.getNumber());
        response.put("size", result.getSize());
        response.put("totalElements", result.getTotalElements());
        response.put("totalPages", result.getTotalPages());
        return response;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCategoryCounts() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (CraftCategory cat : CraftCategory.values()) {
            long count = productRepository.countByCategoryAndPublishedTrueAndModeratedTrue(cat);
            list.add(Map.of("category", cat.name(), "count", count));
        }
        return list;
    }

    @Transactional
    public Map<String, Object> getProductWithArtisan(Long id) {
        return getProductWithArtisan(id, null);
    }

    @Transactional
    public Map<String, Object> getProductWithArtisan(Long id, Long viewerUserId) {
        Product p = productRepository.findById(id)
                .filter(prod -> prod.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        Long ownerUserId = (p.getArtisan() != null && p.getArtisan().getUser() != null)
                ? p.getArtisan().getUser().getId()
                : null;
        boolean isOwnerView = viewerUserId != null && viewerUserId.equals(ownerUserId);

        if (!isOwnerView) {
            productRepository.incrementViews(id);
            p = productRepository.findById(id).orElse(p);
        }

        Map<String, Object> productDto = mapper.toProductDto(p, viewerUserId);
        if (!isOwnerView && ownerUserId != null) {
            Map<String, Object> sellerDto = mapper.toProductDto(p, ownerUserId);
            realtimeEventService.publishAfterCommit(
                    () -> realtimeEventService.sendToUser(ownerUserId, "product_updated", sellerDto)
            );
        }
        return Map.of(
                "product", productDto,
                "artisan", mapper.toArtisanDto(p.getArtisan())
        );
    }

    @Transactional
    public Map<String, Object> getProduct(Long id) {
        Product p = productRepository.findById(id)
                .filter(prod -> prod.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        productRepository.incrementViews(id);
        return mapper.toProductDto(p);
    }

    @Transactional
    public Map<String, Object> createProduct(Artisan artisan, Map<String, Object> body) {
        String titleEn = asString(body.get("titleEn"));
        BigDecimal price = asBigDecimal(body.get("price"), null);
        if (titleEn == null || titleEn.isBlank() || price == null || price.signum() <= 0) {
            throw new BadRequestException("Product title and positive price are required.");
        }

        CraftCategory category = artisan.getCraftFocus();
        if (body.get("category") instanceof String s && !s.isBlank()) {
            category = CraftCategory.valueOf(s.trim().toLowerCase());
        }

        int stock = asInt(body.get("stock"), 5);
        boolean published = body.get("published") == null || Boolean.TRUE.equals(body.get("published"));
        String skuPrefix = artisan.getCluster().length() >= 3
                ? artisan.getCluster().substring(0, 3).toUpperCase().replaceAll("[^A-Z]", "X")
                : "KLS";

        Product product = Product.builder()
                .sku("KS-" + skuPrefix + "-" + ThreadLocalRandom.current().nextInt(1000, 9999))
                .artisan(artisan)
                .artisanName(artisan.getName())
                .cluster(artisan.getCluster())
                .state(artisan.getState())
                .category(category)
                .imageUrl(defaultString(asString(body.get("imageUrl")), ""))
                .originalImageUrl(asString(body.get("originalImageUrl")))
                .titleEn(truncate(titleEn.trim(), 200))
                .titleHi(truncate(defaultString(asString(body.get("titleHi")), titleEn.trim()), 200))
                .descriptionEn(defaultString(asString(body.get("descriptionEn")), ""))
                .descriptionHi(defaultString(asString(body.get("descriptionHi")), ""))
                .bulletsEnJson(mapper.toJson(body.get("bulletsEn")))
                .bulletsHiJson(mapper.toJson(body.get("bulletsHi")))
                .tagsJson(mapper.toJson(body.get("tags")))
                .materialsJson(mapper.toJson(body.get("materials")))
                .color(truncate(defaultString(asString(body.get("color")), "Natural"), 64))
                .dimensions(truncate(defaultString(asString(body.get("dimensions")), "Standard craft size"), 120))
                .weight(truncate(defaultString(asString(body.get("weight")), "500 g"), 64))
                .productionDays(asInt(body.get("productionDays"), 10))
                .hsnCode(truncate(defaultString(asString(body.get("hsnCode")), "5007"), 120))
                .gemCategory(truncate(defaultString(asString(body.get("gemCategory")), "Handicrafts & Artisanal Goods"), 255))
                .rawMaterialCost(asBigDecimal(body.get("rawMaterialCost"), BigDecimal.ZERO))
                .laborHours(asBigDecimal(body.get("laborHours"), BigDecimal.ONE))
                .hourlyLaborRate(asBigDecimal(body.get("hourlyLaborRate"), new BigDecimal("60")))
                .packagingCost(asBigDecimal(body.get("packagingCost"), BigDecimal.ZERO))
                .transportCost(asBigDecimal(body.get("transportCost"), BigDecimal.ZERO))
                .suggestedPrice(asBigDecimal(body.get("suggestedPrice"), price))
                .priceRangeMin(asBigDecimal(body.get("priceRangeMin"), price.multiply(new BigDecimal("0.88"))))
                .priceRangeMax(asBigDecimal(body.get("priceRangeMax"), price.multiply(new BigDecimal("1.12"))))
                .price(price)
                .moq(Math.max(1, asInt(body.get("moq"), 1)))
                .stock(Math.max(0, stock))
                .inStock(stock > 0)
                .published(published)
                .moderated(true)
                .status(published ? ProductStatus.published : ProductStatus.draft)
                .dataOrigin(defaultString(asString(body.get("dataOrigin")), "live_gemini"))
                .voiceTranscript(asString(body.get("voiceTranscript")))
                .sourceLanguage(parseLang(asString(body.get("sourceLanguage"))))
                .pricingReason(asString(body.get("pricingReason")))
                .build();

        Product saved = productRepository.save(product);
        artisan.setActiveListings((int) productRepository.countByArtisanIdAndPublishedTrue(artisan.getId()));
        artisanRepository.save(artisan);
        Map<String, Object> dto = mapper.toProductDto(saved);
        Long ownerUserId = artisan.getUser() != null ? artisan.getUser().getId() : null;
        if (saved.isPublished() && saved.isModerated()) {
            realtimeEventService.publishAfterCommit(() -> realtimeEventService.broadcastProductEvent("product_created", dto));
        } else {
            realtimeEventService.publishAfterCommit(() -> realtimeEventService.sendToUser(ownerUserId, "product_created", dto));
        }
        return dto;
    }

    @Transactional
    public Map<String, Object> updateProduct(Long id, Map<String, Object> patch) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));

        if (patch.containsKey("titleEn") && patch.get("titleEn") instanceof String s && !s.isBlank()) p.setTitleEn(truncate(s.trim(), 200));
        if (patch.containsKey("titleHi") && patch.get("titleHi") instanceof String s) p.setTitleHi(truncate(s.trim(), 200));
        if (patch.containsKey("descriptionEn") && patch.get("descriptionEn") instanceof String s) p.setDescriptionEn(s);
        if (patch.containsKey("descriptionHi") && patch.get("descriptionHi") instanceof String s) p.setDescriptionHi(s);
        if (patch.containsKey("category") && patch.get("category") instanceof String s && !s.isBlank()) {
            try {
                p.setCategory(CraftCategory.valueOf(s.trim().toLowerCase()));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid product category: " + s);
            }
        }
        if (patch.containsKey("bulletsEn")) p.setBulletsEnJson(mapper.toJson(patch.get("bulletsEn")));
        if (patch.containsKey("bulletsHi")) p.setBulletsHiJson(mapper.toJson(patch.get("bulletsHi")));
        if (patch.containsKey("tags")) p.setTagsJson(mapper.toJson(patch.get("tags")));
        if (patch.containsKey("materials")) p.setMaterialsJson(mapper.toJson(patch.get("materials")));
        if (patch.containsKey("hsnCode") && patch.get("hsnCode") instanceof String s) p.setHsnCode(truncate(s.trim(), 120));
        if (patch.containsKey("gemCategory") && patch.get("gemCategory") instanceof String s) p.setGemCategory(truncate(s.trim(), 255));
        if (patch.containsKey("voiceTranscript") && patch.get("voiceTranscript") instanceof String s) p.setVoiceTranscript(s);
        if (patch.containsKey("sourceLanguage") && patch.get("sourceLanguage") instanceof String s) {
            LanguageCode parsed = parseLang(s);
            if (parsed != null) p.setSourceLanguage(parsed);
        }
        if (patch.containsKey("price")) {
            BigDecimal price = asBigDecimal(patch.get("price"), p.getPrice());
            if (price.signum() > 0) p.setPrice(price);
        }
        if (patch.containsKey("rawMaterialCost")) p.setRawMaterialCost(asBigDecimal(patch.get("rawMaterialCost"), p.getRawMaterialCost()));
        if (patch.containsKey("laborHours")) p.setLaborHours(asBigDecimal(patch.get("laborHours"), p.getLaborHours()));
        if (patch.containsKey("hourlyLaborRate")) p.setHourlyLaborRate(asBigDecimal(patch.get("hourlyLaborRate"), p.getHourlyLaborRate()));
        if (patch.containsKey("packagingCost")) p.setPackagingCost(asBigDecimal(patch.get("packagingCost"), p.getPackagingCost()));
        if (patch.containsKey("transportCost")) p.setTransportCost(asBigDecimal(patch.get("transportCost"), p.getTransportCost()));
        if (patch.containsKey("stock")) {
            int s = Math.max(0, asInt(patch.get("stock"), p.getStock()));
            p.setStock(s);
            p.setInStock(s > 0);
        }
        if (patch.containsKey("moq")) p.setMoq(Math.max(1, asInt(patch.get("moq"), p.getMoq())));
        if (patch.containsKey("published") && patch.get("published") instanceof Boolean b) {
            p.setPublished(b);
            p.setStatus(b ? ProductStatus.published : ProductStatus.draft);
        }
        if (patch.containsKey("moderated") && patch.get("moderated") instanceof Boolean b) p.setModerated(b);
        if (patch.containsKey("status") && patch.get("status") instanceof String s) {
            p.setStatus(ProductStatus.valueOf(s.trim().toLowerCase()));
        }
        Product saved = productRepository.save(p);
        Map<String, Object> dto = mapper.toProductDto(saved);
        Long ownerUserId = saved.getArtisan().getUser() != null ? saved.getArtisan().getUser().getId() : null;
        if (saved.isPublished() && saved.isModerated()) {
            realtimeEventService.publishAfterCommit(() -> realtimeEventService.broadcastProductEvent("product_updated", dto));
        } else {
            Long pid = saved.getId();
            realtimeEventService.publishAfterCommit(() -> {
                realtimeEventService.broadcastProductDeleted(pid);
                realtimeEventService.sendToUser(ownerUserId, "product_updated", dto);
            });
        }
        return dto;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listSellerProducts(Artisan artisan, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Page<Product> result = productRepository.findByArtisanIdAndDeletedAtIsNullOrderByCreatedAtDesc(
                artisan.getId(), PageRequest.of(safePage, safeSize)
        );
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("products", result.getContent().stream().map(mapper::toProductDto).toList());
        response.put("page", result.getNumber());
        response.put("size", result.getSize());
        response.put("totalElements", result.getTotalElements());
        response.put("totalPages", result.getTotalPages());
        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSellerProduct(Artisan artisan, Long id) {
        Product p = productRepository.findByIdAndArtisanIdAndDeletedAtIsNull(id, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        return mapper.toProductDto(p);
    }

    @Transactional
    public Map<String, Object> updateProductForArtisan(Artisan artisan, Long id, Map<String, Object> patch) {
        Product p = productRepository.findByIdAndArtisanIdAndDeletedAtIsNull(id, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        Map<String, Object> updated = updateProduct(p.getId(), patch);
        artisan.setActiveListings((int) productRepository.countByArtisanIdAndPublishedTrueAndDeletedAtIsNull(artisan.getId()));
        artisanRepository.save(artisan);
        return updated;
    }

    @Transactional
    public void deleteProductForArtisan(Artisan artisan, Long id) {
        Product p = productRepository.findByIdAndArtisanIdAndDeletedAtIsNull(id, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        performSafeDelete(p, artisan);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> buildGemExportForArtisan(Artisan artisan, Long id) {
        Product p = productRepository.findByIdAndArtisanIdAndDeletedAtIsNull(id, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        return buildGemExport(p.getId());
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product p = productRepository.findById(id)
                .filter(prod -> prod.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        performSafeDelete(p, p.getArtisan());
    }

    /**
     * Safely deletes a product even when buyers have saved, messaged, inquired, or ordered it:
     * - Detaches saved_products join rows and nulls chat_messages.product_id (snapshots remain).
     * - Hard-deletes the row when no inquiries or orders reference it.
     * - Soft-deletes (sets deletedAt + unpublishes) when inquiries or orders exist so historical
     *   transactions stay intact without hitting MySQL foreign-key constraint errors.
     */
    private void performSafeDelete(Product p, Artisan artisan) {
        Long pid = p.getId();
        buyerProfileRepository.deleteSavedProductLinks(pid);
        chatMessageRepository.detachProduct(pid);

        boolean hasTransactions = buyerInquiryRepository.countByProductId(pid) > 0
                || marketplaceOrderRepository.countByProductId(pid) > 0;
        if (hasTransactions) {
            p.setDeletedAt(java.time.Instant.now());
            p.setPublished(false);
            p.setModerated(false);
            p.setStatus(ProductStatus.draft);
            productRepository.save(p);
        } else {
            productRepository.delete(p);
        }

        artisan.setActiveListings((int) productRepository.countByArtisanIdAndPublishedTrueAndDeletedAtIsNull(artisan.getId()));
        artisanRepository.save(artisan);
        realtimeEventService.publishAfterCommit(() -> realtimeEventService.broadcastProductDeleted(pid));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> buildGemExport(Long id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        Map<String, Object> seller = new LinkedHashMap<>();
        seller.put("artisanName", p.getArtisanName());
        seller.put("cluster", p.getCluster());
        seller.put("state", p.getState());
        seller.put("verificationStatus", p.getArtisan().getVerifiedStatus().name());

        Map<String, Object> item = new LinkedHashMap<>();
        item.put("sku", p.getSku());
        item.put("category", p.getGemCategory());
        item.put("hsnCode", p.getHsnCode());
        item.put("titleEnglish", p.getTitleEn());
        item.put("titleHindi", p.getTitleHi());
        item.put("materials", mapper.fromJsonList(p.getMaterialsJson()));
        item.put("dimensions", p.getDimensions());
        item.put("weight", p.getWeight());
        item.put("unitPriceINR", p.getPrice());
        item.put("minimumOrderQuantity", p.getMoq());
        item.put("availableStock", p.getStock());
        item.put("countryOfOrigin", "India");

        return Map.of(
                "simulatedIntegration", true,
                "notice", "Marketplace export preview (SIMULATED). Real integration requires GeM seller onboarding.",
                "gemPayload", Map.of("sellerProfile", seller, "catalogItem", item)
        );
    }

    private String asString(Object o) { return o instanceof String s ? s : null; }
    private String truncate(String v, int max) { return (v != null && v.length() > max) ? v.substring(0, max) : v; }
    private String defaultString(String v, String fallback) { return (v == null || v.isBlank()) ? fallback : v; }
    private int asInt(Object o, int fallback) {
        if (o instanceof Number n) return n.intValue();
        try { return o != null ? Integer.parseInt(o.toString()) : fallback; } catch (Exception e) { return fallback; }
    }
    private BigDecimal asBigDecimal(Object o, BigDecimal fallback) {
        if (o == null) return fallback;
        if (o instanceof BigDecimal bd) return bd;
        try { return new BigDecimal(o.toString().trim()); } catch (Exception e) { return fallback; }
    }
    private LanguageCode parseLang(String s) {
        if (s == null || s.isBlank()) return null;
        try { return LanguageCode.valueOf(s.trim().toLowerCase()); } catch (Exception e) { return null; }
    }
}
