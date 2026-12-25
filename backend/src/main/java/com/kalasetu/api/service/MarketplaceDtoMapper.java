package com.kalasetu.api.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.ArtisanNotification;
import com.kalasetu.api.entity.BuyerInquiry;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.ChatMessage;
import com.kalasetu.api.entity.MarketplaceOrder;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.QuotationEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Serializes Phase 2 JPA entities into the exact JSON shapes expected by the KalaSetu React frontend.
 */
@Component
@RequiredArgsConstructor
public class MarketplaceDtoMapper {

    private final ObjectMapper objectMapper;

    public String toJson(Object value) {
        if (value == null) return "[]";
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return "[]";
        }
    }

    public List<String> fromJsonList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    public Map<String, String> fromJsonMap(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    public Map<String, Object> toArtisanDto(Artisan a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(a.getId()));
        m.put("name", a.getName());
        m.put("cluster", a.getCluster());
        m.put("state", a.getState());
        m.put("craftFocus", a.getCraftFocus().name());
        m.put("phoneMasked", a.getPhoneMasked() != null ? a.getPhoneMasked() : "");
        m.put("preferredLanguage", a.getPreferredLanguage().name());
        m.put("verifiedGI", a.isVerifiedGI());
        m.put("verifiedStatus", a.getVerifiedStatus().name());
        m.put("onboardedAt", a.getOnboardedAt() != null ? a.getOnboardedAt().toString() : "");
        m.put("monthlyRevenue", a.getMonthlyRevenue());
        m.put("completedOrders", a.getCompletedOrders());
        m.put("activeListings", a.getActiveListings());
        m.put("productionCapacity", a.getProductionCapacity() != null ? a.getProductionCapacity() : "");
        m.put("bio", a.getBio() != null ? a.getBio() : "");
        m.put("avatarUrl", a.getAvatarUrl() != null ? a.getAvatarUrl() : "");
        return m;
    }

    public Map<String, Object> toBuyerProfileDto(BuyerProfile b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(b.getId()));
        m.put("businessName", b.getBusinessName());
        m.put("contactPerson", b.getContactPerson());
        m.put("businessCategory", b.getBusinessCategory() != null ? b.getBusinessCategory() : "");
        m.put("businessType", b.getBusinessType());
        m.put("location", b.getLocation() != null ? b.getLocation() : "");
        m.put("preferredCategories", fromJsonList(b.getPreferredCategoriesJson()));
        m.put("expectedMonthlyQty", b.getExpectedMonthlyQty() != null ? b.getExpectedMonthlyQty() : "");
        m.put("verified", b.isVerified());
        return m;
    }

    public Map<String, Object> toProductDto(Product p) {
        return toProductDto(p, null);
    }

    public Map<String, Object> toProductDto(Product p, Long viewerUserId) {
        boolean isOwn = viewerUserId != null
                && p.getArtisan() != null
                && p.getArtisan().getUser() != null
                && viewerUserId.equals(p.getArtisan().getUser().getId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(p.getId()));
        m.put("sku", p.getSku());
        m.put("artisanId", String.valueOf(p.getArtisan().getId()));
        m.put("artisanName", p.getArtisanName());
        m.put("cluster", p.getCluster());
        m.put("state", p.getState());
        m.put("category", p.getCategory().name());
        m.put("imageUrl", p.getImageUrl());
        m.put("originalImageUrl", p.getOriginalImageUrl());
        m.put("titleEn", p.getTitleEn());
        m.put("titleHi", p.getTitleHi());
        m.put("descriptionEn", p.getDescriptionEn() != null ? p.getDescriptionEn() : "");
        m.put("descriptionHi", p.getDescriptionHi() != null ? p.getDescriptionHi() : "");
        m.put("bulletsEn", fromJsonList(p.getBulletsEnJson()));
        m.put("bulletsHi", fromJsonList(p.getBulletsHiJson()));
        m.put("tags", fromJsonList(p.getTagsJson()));
        m.put("materials", fromJsonList(p.getMaterialsJson()));
        m.put("color", p.getColor());
        m.put("dimensions", p.getDimensions());
        m.put("weight", p.getWeight());
        m.put("productionDays", p.getProductionDays());
        m.put("hsnCode", p.getHsnCode() != null ? p.getHsnCode() : "");
        m.put("gemCategory", p.getGemCategory() != null ? p.getGemCategory() : "");
        m.put("rawMaterialCost", p.getRawMaterialCost());
        m.put("laborHours", p.getLaborHours());
        m.put("hourlyLaborRate", p.getHourlyLaborRate());
        m.put("packagingCost", p.getPackagingCost());
        m.put("transportCost", p.getTransportCost());
        m.put("suggestedPrice", p.getSuggestedPrice());
        m.put("priceRangeMin", p.getPriceRangeMin());
        m.put("priceRangeMax", p.getPriceRangeMax());
        m.put("price", p.getPrice());
        m.put("moq", p.getMoq());
        m.put("stock", p.getStock());
        m.put("inStock", p.isInStock());
        m.put("published", p.isPublished());
        m.put("moderated", p.isModerated());
        m.put("status", p.getStatus().name());
        m.put("dataOrigin", p.getDataOrigin());
        m.put("createdAt", p.getCreatedAt().toString());
        m.put("updatedAt", p.getUpdatedAt().toString());
        m.put("views", p.getViews());
        m.put("inquiriesCount", p.getInquiriesCount());
        m.put("voiceTranscript", p.getVoiceTranscript());
        m.put("sourceLanguage", p.getSourceLanguage() != null ? p.getSourceLanguage().name() : null);
        m.put("pricingReason", p.getPricingReason());
        m.put("isOwnProduct", isOwn);
        return m;
    }

    public Map<String, Object> toInquiryDto(BuyerInquiry inq) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(inq.getId()));
        m.put("productId", String.valueOf(inq.getProduct().getId()));
        m.put("productTitle", inq.getProductTitle());
        m.put("productImage", inq.getProductImage());
        m.put("artisanId", String.valueOf(inq.getArtisan().getId()));
        m.put("artisanName", inq.getArtisanName());
        m.put("buyerId", inq.getBuyer() != null ? String.valueOf(inq.getBuyer().getId()) : null);
        m.put("buyerName", inq.getBuyerName());
        m.put("organization", inq.getOrganization());
        m.put("buyerType", inq.getBuyerType());
        m.put("quantity", inq.getQuantity());
        m.put("offeredPricePerUnit", inq.getOfferedPricePerUnit());
        m.put("counterPricePerUnit", inq.getCounterPricePerUnit());
        m.put("deliveryLocation", inq.getDeliveryLocation());
        m.put("requiredByDate", inq.getRequiredByDate() != null ? inq.getRequiredByDate().toString() : null);
        m.put("productionTimelineDays", inq.getProductionTimelineDays());
        m.put("message", inq.getMessage());
        m.put("status", inq.getStatus());
        m.put("artisanResponse", inq.getArtisanResponse());

        List<Map<String, Object>> history = new ArrayList<>();
        for (QuotationEvent ev : inq.getHistory()) {
            Map<String, Object> em = new LinkedHashMap<>();
            em.put("at", ev.getCreatedAt() != null ? ev.getCreatedAt().toString() : "");
            em.put("actor", ev.getActor());
            em.put("action", ev.getAction());
            em.put("pricePerUnit", ev.getPricePerUnit());
            em.put("note", ev.getNote());
            history.add(em);
        }
        m.put("history", history);
        m.put("createdAt", inq.getCreatedAt().toString());
        m.put("updatedAt", inq.getUpdatedAt().toString());
        return m;
    }

    public Map<String, Object> toOrderDto(MarketplaceOrder o) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(o.getId()));
        m.put("orderNumber", o.getOrderNumber());
        m.put("inquiryId", o.getInquiry() != null ? String.valueOf(o.getInquiry().getId()) : null);
        m.put("productId", String.valueOf(o.getProduct().getId()));
        m.put("productTitle", o.getProductTitle());
        m.put("productImage", o.getProductImage());
        m.put("artisanId", String.valueOf(o.getArtisan().getId()));
        m.put("artisanName", o.getArtisanName());
        m.put("buyerId", o.getBuyer() != null ? String.valueOf(o.getBuyer().getId()) : null);
        m.put("buyerOrganization", o.getBuyerOrganization());
        m.put("quantity", o.getQuantity());
        m.put("unitPrice", o.getUnitPrice());
        m.put("totalAmount", o.getTotalAmount());
        m.put("deliveryLocation", o.getDeliveryLocation());
        m.put("status", o.getStatus().name());
        m.put("createdAt", o.getCreatedAt().toString());
        m.put("updatedAt", o.getUpdatedAt().toString());
        return m;
    }

    public Map<String, Object> toMessageDto(ChatMessage msg) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(msg.getId()));
        m.put("threadId", msg.getThreadId());
        m.put("artisanId", String.valueOf(msg.getArtisan().getId()));
        m.put("artisanName", msg.getArtisanName());
        m.put("buyerId", msg.getBuyer() != null ? String.valueOf(msg.getBuyer().getId()) : null);
        m.put("buyerOrg", msg.getBuyerOrg());
        m.put("productId", msg.getProduct() != null ? String.valueOf(msg.getProduct().getId()) : null);
        m.put("productTitle", msg.getProductTitle());
        m.put("senderRole", msg.getSenderRole());
        m.put("senderName", msg.getSenderName());
        m.put("text", msg.getText());
        m.put("language", msg.getLanguage().name());
        m.put("translatedText", msg.getTranslatedText());
        m.put("translatedLang", msg.getTranslatedLang() != null ? msg.getTranslatedLang().name() : null);
        m.put("read", msg.isRead());
        m.put("createdAt", msg.getCreatedAt().toString());
        return m;
    }

    public Map<String, Object> toNotificationDto(ArtisanNotification n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.valueOf(n.getId()));
        m.put("artisanId", String.valueOf(n.getArtisan().getId()));
        m.put("type", n.getType());
        m.put("titleKey", n.getTitleKey());
        m.put("messages", fromJsonMap(n.getMessagesJson()));
        m.put("read", n.isRead());
        m.put("createdAt", n.getCreatedAt().toString());
        return m;
    }
}
