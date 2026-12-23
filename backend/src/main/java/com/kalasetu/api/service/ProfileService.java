package com.kalasetu.api.service;

import com.kalasetu.api.dto.BuyerProfilePatchRequest;
import com.kalasetu.api.dto.BuyerSummaryResponse;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.OrderStatus;
import com.kalasetu.api.enums.VerifiedStatus;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ArtisanRepository artisanRepository;
    private final BuyerProfileRepository buyerProfileRepository;
    private final BuyerInquiryRepository inquiryRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final ChatMessageRepository messageRepository;
    private final MarketplaceDtoMapper mapper;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllArtisans() {
        return artisanRepository.findAll().stream().map(mapper::toArtisanDto).toList();
    }

    @Transactional
    public Artisan ensureArtisanProfile(User user) {
        return artisanRepository.findByUserId(user.getId())
                .orElseGet(() -> artisanRepository.save(Artisan.builder()
                        .user(user)
                        .name(user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() : user.getEmail())
                        .cluster("Independent Cluster")
                        .state("India")
                        .craftFocus(CraftCategory.textile)
                        .preferredLanguage(LanguageCode.hi)
                        .verifiedStatus(VerifiedStatus.pending)
                        .avatarUrl(user.getProfilePictureUrl())
                        .build()));
    }

    @Transactional
    public BuyerProfile ensureBuyerProfile(User user) {
        return buyerProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> buyerProfileRepository.save(BuyerProfile.builder()
                        .user(user)
                        .businessName(user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() + " Sourcing" : "KalaSetu Buyer")
                        .contactPerson(user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() : user.getEmail())
                        .businessType("retailer")
                        .location("India")
                        .preferredCategoriesJson("[]")
                        .verified(false)
                        .build()));
    }

    @Transactional
    public Map<String, Object> updateArtisan(Long artisanId, Map<String, Object> patch, boolean isAdmin) {
        Artisan artisan = artisanRepository.findById(artisanId)
                .orElseThrow(() -> new ResourceNotFoundException("Artisan not found."));

        if (patch.containsKey("name") && patch.get("name") instanceof String s && !s.isBlank()) {
            artisan.setName(s.trim());
        }
        if (patch.containsKey("cluster") && patch.get("cluster") instanceof String s && !s.isBlank()) {
            artisan.setCluster(s.trim());
        }
        if (patch.containsKey("state") && patch.get("state") instanceof String s && !s.isBlank()) {
            artisan.setState(s.trim());
        }
        if (patch.containsKey("bio") && patch.get("bio") instanceof String s) {
            artisan.setBio(s);
        }
        if (patch.containsKey("productionCapacity") && patch.get("productionCapacity") instanceof String s) {
            artisan.setProductionCapacity(s);
        }
        if (patch.containsKey("craftFocus") && patch.get("craftFocus") instanceof String s) {
            artisan.setCraftFocus(CraftCategory.valueOf(s.trim().toLowerCase()));
        }
        if (patch.containsKey("preferredLanguage") && patch.get("preferredLanguage") instanceof String s) {
            artisan.setPreferredLanguage(LanguageCode.valueOf(s.trim().toLowerCase()));
        }
        if (isAdmin) {
            if (patch.containsKey("verifiedGI") && patch.get("verifiedGI") instanceof Boolean b) {
                artisan.setVerifiedGI(b);
            }
            if (patch.containsKey("verifiedStatus") && patch.get("verifiedStatus") instanceof String s) {
                artisan.setVerifiedStatus(VerifiedStatus.valueOf(s.trim().toLowerCase()));
            }
        }
        return mapper.toArtisanDto(artisanRepository.save(artisan));
    }

    @Transactional
    public Map<String, Object> updateBuyerProfile(BuyerProfile buyer, BuyerProfilePatchRequest patch) {
        if (patch.businessName() != null && !patch.businessName().isBlank()) {
            buyer.setBusinessName(patch.businessName().trim());
        }
        if (patch.contactPerson() != null && !patch.contactPerson().isBlank()) {
            buyer.setContactPerson(patch.contactPerson().trim());
        }
        if (patch.businessCategory() != null) {
            buyer.setBusinessCategory(patch.businessCategory().trim());
        }
        if (patch.businessType() != null && !patch.businessType().isBlank()) {
            buyer.setBusinessType(patch.businessType().trim());
        }
        if (patch.location() != null && !patch.location().isBlank()) {
            buyer.setLocation(patch.location().trim());
        }
        if (patch.expectedMonthlyQty() != null) {
            buyer.setExpectedMonthlyQty(patch.expectedMonthlyQty().trim());
        }
        if (patch.preferredCategories() != null) {
            buyer.setPreferredCategoriesJson(mapper.toJson(patch.preferredCategories()));
        }
        return mapper.toBuyerProfileDto(buyerProfileRepository.save(buyer));
    }

    @Transactional(readOnly = true)
    public BuyerSummaryResponse getBuyerSummary(BuyerProfile buyer) {
        long savedProducts = buyer.getSavedProducts().size();
        long savedArtisans = buyer.getSavedArtisans().size();
        long openRfqs = inquiryRepository.findByBuyerIdOrderByCreatedAtDesc(buyer.getId()).stream()
                .filter(inq -> "new".equals(inq.getStatus()) || "countered".equals(inq.getStatus()))
                .count();
        long activeOrders = orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyer.getId()).stream()
                .filter(ord -> ord.getStatus() != OrderStatus.completed)
                .count();
        long unreadMessages = messageRepository.findByBuyerIdOrderByCreatedAtAsc(buyer.getId()).stream()
                .filter(msg -> "seller".equalsIgnoreCase(msg.getSenderRole()) && !msg.isRead())
                .count();
        return new BuyerSummaryResponse(
                savedProducts,
                savedArtisans,
                savedProducts + savedArtisans,
                openRfqs,
                activeOrders,
                unreadMessages
        );
    }
}
