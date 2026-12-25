package com.kalasetu.api.controller;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.InquiryOrderService;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import com.kalasetu.api.service.ProductService;
import com.kalasetu.api.service.ProfileService;
import com.kalasetu.api.service.SelfDealingPolicy;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class BootstrapController {

    private final ProfileService profileService;
    private final ProductService productService;
    private final InquiryOrderService inquiryOrderService;
    private final ChatMessageRepository messageRepository;
    private final ArtisanNotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final MarketplaceDtoMapper mapper;
    private final AiProperties aiProperties;
    private final SelfDealingPolicy selfDealingPolicy;

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "ok", true,
                "service", "kalasetu-spring-api",
                "geminiConfigured", aiProperties.isConfigured()
        ));
    }

    @GetMapping("/bootstrap")
    @Transactional
    public ResponseEntity<Map<String, Object>> bootstrap(@AuthenticationPrincipal UserPrincipal principal) {
        Map<String, Object> buyerDto = Map.of(
                "id", "guest",
                "businessName", "Guest Buyer",
                "contactPerson", "Guest",
                "businessCategory", "Handicrafts",
                "businessType", "retailer",
                "location", "India",
                "preferredCategories", List.of(),
                "expectedMonthlyQty", "",
                "verified", false
        );
        List<String> savedProductIds = Collections.emptyList();
        List<String> savedArtisanIds = Collections.emptyList();
        List<Map<String, Object>> notifications = Collections.emptyList();
        List<Map<String, Object>> inquiries = Collections.emptyList();
        List<Map<String, Object>> orders = Collections.emptyList();
        List<Map<String, Object>> sentInquiries = Collections.emptyList();
        List<Map<String, Object>> sentOrders = Collections.emptyList();
        List<Map<String, Object>> messages = Collections.emptyList();
        List<Map<String, Object>> sentMessages = Collections.emptyList();
        String activeArtisanId = null;

        if (principal != null) {
            User user = userRepository.findById(principal.getId()).orElse(null);
            if (user != null) {
                String activeRole = principal.getRole();
                if ("BUYER".equals(activeRole)) {
                    BuyerProfile bp = profileService.ensureBuyerProfile(user);
                    buyerDto = mapper.toBuyerProfileDto(bp);
                    savedProductIds = bp.getSavedProducts().stream().map(p -> String.valueOf(p.getId())).toList();
                    savedArtisanIds = bp.getSavedArtisans().stream().map(a -> String.valueOf(a.getId())).toList();
                    inquiries = inquiryOrderService.listBuyerInquiries(bp, null);
                    orders = inquiryOrderService.listBuyerOrders(bp);
                    sentInquiries = inquiries;
                    sentOrders = orders;
                    messages = messageRepository.findByBuyerIdOrderByCreatedAtAsc(bp.getId())
                            .stream()
                            .filter(m -> !selfDealingPolicy.isSelfChat(m))
                            .map(mapper::toMessageDto).toList();
                    sentMessages = messages;
                } else if ("SELLER".equals(activeRole)) {
                    Artisan artisan = profileService.ensureArtisanProfile(user);
                    BuyerProfile bp = profileService.ensureBuyerProfile(user);
                    buyerDto = mapper.toBuyerProfileDto(bp);
                    activeArtisanId = String.valueOf(artisan.getId());
                    inquiries = inquiryOrderService.listInquiries(artisan.getId());
                    orders = inquiryOrderService.listArtisanOrders(artisan.getId());
                    sentInquiries = inquiryOrderService.listBuyerInquiries(bp, null);
                    sentOrders = inquiryOrderService.listBuyerOrders(bp);
                    // Keep seller-inbox chats strictly separate from outgoing buyer chats; never include self-chats.
                    messages = messageRepository.findByArtisanIdOrderByCreatedAtAsc(artisan.getId())
                            .stream()
                            .filter(m -> !selfDealingPolicy.isSelfChat(m))
                            .map(mapper::toMessageDto).toList();
                    sentMessages = messageRepository.findByBuyerIdOrderByCreatedAtAsc(bp.getId())
                            .stream()
                            .filter(m -> !selfDealingPolicy.isSelfChat(m))
                            .map(mapper::toMessageDto).toList();
                    notifications = notificationRepository.findByArtisanIdOrderByCreatedAtDesc(artisan.getId())
                            .stream().map(mapper::toNotificationDto).toList();
                } else if ("ADMIN".equals(activeRole)) {
                    inquiries = inquiryOrderService.listInquiries(null);
                    orders = inquiryOrderService.listOrders();
                }
            }
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("artisans", profileService.getAllArtisans());
        payload.put("activeArtisanId", activeArtisanId);
        payload.put("buyerProfile", buyerDto);
        Long viewerUserId = principal != null ? principal.getId() : null;
        boolean publishedOnly = principal == null || "BUYER".equals(principal.getRole());
        payload.put("products", productService.listProducts(null, null, publishedOnly, viewerUserId));
        payload.put("inquiries", inquiries);
        payload.put("orders", orders);
        payload.put("sentInquiries", sentInquiries);
        payload.put("sentOrders", sentOrders);
        payload.put("messages", messages);
        payload.put("sentMessages", sentMessages);
        payload.put("savedProductIds", savedProductIds);
        payload.put("savedArtisanIds", savedArtisanIds);
        payload.put("notifications", notifications);
        payload.put("geminiConfigured", aiProperties.isConfigured());
        payload.put("datasetNotice", "Powered by KalaSetu Spring Boot + MySQL 8 backend.");
        return ResponseEntity.ok(payload);
    }
}
