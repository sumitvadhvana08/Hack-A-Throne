package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.ProductStatus;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final ArtisanRepository artisanRepository;
    private final MarketplaceDtoMapper mapper;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listProducts(String category, Long artisanId, boolean publishedOnly) {
        List<Product> products;
        if (artisanId != null) {
            products = productRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId);
        } else if (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category)) {
            CraftCategory cat = CraftCategory.valueOf(category.trim().toLowerCase());
            products = publishedOnly
                    ? productRepository.findByCategoryAndPublishedTrueOrderByCreatedAtDesc(cat)
                    : productRepository.findByCategoryOrderByCreatedAtDesc(cat);
        } else {
            products = publishedOnly
                    ? productRepository.findByPublishedTrueOrderByCreatedAtDesc()
                    : productRepository.findAllByOrderByCreatedAtDesc();
        }
        return products.stream().map(mapper::toProductDto).toList();
    }

    @Transactional
    public Map<String, Object> getProduct(Long id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        p.setViews(p.getViews() + 1);
        return mapper.toProductDto(productRepository.save(p));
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
                .titleEn(titleEn.trim())
                .titleHi(defaultString(asString(body.get("titleHi")), titleEn.trim()))
                .descriptionEn(defaultString(asString(body.get("descriptionEn")), ""))
                .descriptionHi(defaultString(asString(body.get("descriptionHi")), ""))
                .bulletsEnJson(mapper.toJson(body.get("bulletsEn")))
                .bulletsHiJson(mapper.toJson(body.get("bulletsHi")))
                .tagsJson(mapper.toJson(body.get("tags")))
                .materialsJson(mapper.toJson(body.get("materials")))
                .color(defaultString(asString(body.get("color")), "Natural"))
                .dimensions(defaultString(asString(body.get("dimensions")), "Standard craft size"))
                .weight(defaultString(asString(body.get("weight")), "500 g"))
                .productionDays(asInt(body.get("productionDays"), 10))
                .hsnCode(defaultString(asString(body.get("hsnCode")), "5007"))
                .gemCategory(defaultString(asString(body.get("gemCategory")), "Handicrafts & Artisanal Goods"))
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
        return mapper.toProductDto(saved);
    }

    @Transactional
    public Map<String, Object> updateProduct(Long id, Map<String, Object> patch) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));

        if (patch.containsKey("titleEn") && patch.get("titleEn") instanceof String s && !s.isBlank()) p.setTitleEn(s.trim());
        if (patch.containsKey("titleHi") && patch.get("titleHi") instanceof String s) p.setTitleHi(s.trim());
        if (patch.containsKey("descriptionEn") && patch.get("descriptionEn") instanceof String s) p.setDescriptionEn(s);
        if (patch.containsKey("descriptionHi") && patch.get("descriptionHi") instanceof String s) p.setDescriptionHi(s);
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
        return mapper.toProductDto(productRepository.save(p));
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        Artisan artisan = p.getArtisan();
        productRepository.delete(p);
        artisan.setActiveListings((int) productRepository.countByArtisanIdAndPublishedTrue(artisan.getId()));
        artisanRepository.save(artisan);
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
    private String defaultString(String v, String fallback) { return (v == null || v.isBlank()) ? fallback : v; }
    private int asInt(Object o, int fallback) {
        if (o instanceof Number n) return n.intValue();
        try { return o != null ? Integer.parseInt(o.toString()) : fallback; } catch (Exception e) { return fallback; }
    }
    private BigDecimal asBigDecimal(Object o, BigDecimal fallback) {
        if (o instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        try { return o != null ? new BigDecimal(o.toString()) : fallback; } catch (Exception e) { return fallback; }
    }
    private LanguageCode parseLang(String s) {
        if (s == null || s.isBlank()) return null;
        try { return LanguageCode.valueOf(s.trim().toLowerCase()); } catch (Exception e) { return null; }
    }
}
