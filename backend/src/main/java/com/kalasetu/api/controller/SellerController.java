package com.kalasetu.api.controller;

import com.kalasetu.api.dto.RespondInquiryRequest;
import com.kalasetu.api.dto.seller.OrderStatusUpdateRequest;
import com.kalasetu.api.dto.seller.SellerDashboardResponse;
import com.kalasetu.api.dto.seller.SellerMessageRequest;
import com.kalasetu.api.dto.seller.SellerProfileUpdateRequest;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.ArtisanNotification;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.ChatMessage;
import com.kalasetu.api.entity.MarketplaceOrder;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.OrderStatus;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.InquiryOrderService;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import com.kalasetu.api.service.ProductService;
import com.kalasetu.api.service.ProfileService;
import com.kalasetu.api.service.RealtimeEventService;
import com.kalasetu.api.service.SelfDealingPolicy;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Seller-only endpoints under /api/seller/** (requires ROLE_SELLER).
 * Artisan ownership is ALWAYS resolved from the authenticated JWT.
 */
@RestController
@RequestMapping("/api/seller")
@RequiredArgsConstructor
public class SellerController {

    private final UserRepository userRepository;
    private final ArtisanRepository artisanRepository;
    private final BuyerProfileRepository buyerProfileRepository;
    private final ProductRepository productRepository;
    private final BuyerInquiryRepository inquiryRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final ChatMessageRepository messageRepository;
    private final ArtisanNotificationRepository notificationRepository;
    private final ProfileService profileService;
    private final ProductService productService;
    private final InquiryOrderService inquiryOrderService;
    private final MarketplaceDtoMapper mapper;
    private final RealtimeEventService realtimeEventService;
    private final SelfDealingPolicy selfDealingPolicy;

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(Map.of("artisan", mapper.toArtisanDto(artisan)));
    }

    @PatchMapping("/profile")
    @Transactional
    public ResponseEntity<Map<String, Object>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SellerProfileUpdateRequest req
    ) {
        Artisan artisan = resolveArtisan(principal);
        if (req.name() != null && !req.name().isBlank()) artisan.setName(req.name().trim());
        if (req.cluster() != null && !req.cluster().isBlank()) artisan.setCluster(req.cluster().trim());
        if (req.state() != null && !req.state().isBlank()) artisan.setState(req.state().trim());
        if (req.craftFocus() != null && !req.craftFocus().isBlank()) {
            try {
                artisan.setCraftFocus(CraftCategory.valueOf(req.craftFocus().trim().toLowerCase(Locale.ROOT)));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("craftFocus must be textile, pottery, metalwork, wood, or jewelry.");
            }
        }
        if (req.preferredLanguage() != null && !req.preferredLanguage().isBlank()) {
            try {
                artisan.setPreferredLanguage(LanguageCode.valueOf(req.preferredLanguage().trim().toLowerCase(Locale.ROOT)));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("preferredLanguage must be en, hi, or gu.");
            }
        }
        if (req.productionCapacity() != null) artisan.setProductionCapacity(req.productionCapacity().trim());
        if (req.bio() != null) artisan.setBio(req.bio().trim());
        if (req.avatarUrl() != null) artisan.setAvatarUrl(req.avatarUrl().trim());

        Artisan saved = artisanRepository.save(artisan);
        return ResponseEntity.ok(Map.of("artisan", mapper.toArtisanDto(saved)));
    }

    @GetMapping("/dashboard")
    @Transactional(readOnly = true)
    public ResponseEntity<SellerDashboardResponse> getDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        Artisan artisan = resolveArtisan(principal);
        Long artisanId = artisan.getId();

        long totalListings = productRepository.countByArtisanIdAndDeletedAtIsNull(artisanId);
        long activeListings = productRepository.countByArtisanIdAndPublishedTrueAndDeletedAtIsNull(artisanId);
        long openInquiries = inquiryRepository.countByArtisanIdAndStatus(artisanId, "new")
                + inquiryRepository.countByArtisanIdAndStatus(artisanId, "countered");
        long confirmedOrders = orderRepository.countByArtisanIdAndStatus(artisanId, OrderStatus.confirmed);
        long inProdOrders = orderRepository.countByArtisanIdAndStatus(artisanId, OrderStatus.in_production);
        long shippedOrders = orderRepository.countByArtisanIdAndStatus(artisanId, OrderStatus.shipped);
        long completedOrders = orderRepository.countByArtisanIdAndStatus(artisanId, OrderStatus.completed);
        long unreadMessages = messageRepository.countByArtisanIdAndSenderRoleAndReadFalse(artisanId, "buyer");
        long unreadNotifications = notificationRepository.countByArtisanIdAndReadFalse(artisanId);

        BigDecimal revenue = (artisan.getMonthlyRevenue() == null ? BigDecimal.ZERO : artisan.getMonthlyRevenue())
                .setScale(2, RoundingMode.HALF_UP);

        return ResponseEntity.ok(new SellerDashboardResponse(
                totalListings,
                activeListings,
                openInquiries,
                confirmedOrders + inProdOrders + shippedOrders,
                completedOrders,
                revenue,
                unreadMessages,
                unreadNotifications
        ));
    }

    @GetMapping("/products")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listProducts(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(productService.listSellerProducts(artisan, page, size));
    }

    @GetMapping("/products/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(Map.of("product", productService.getSellerProduct(artisan, id)));
    }

    @PostMapping("/products")
    @Transactional
    public ResponseEntity<Map<String, Object>> createProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("product", productService.createProduct(artisan, body)));
    }

    @PatchMapping("/products/{id}")
    @Transactional
    public ResponseEntity<Map<String, Object>> updateProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Object> patch
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(Map.of("product", productService.updateProductForArtisan(artisan, id, patch)));
    }

    @DeleteMapping("/products/{id}")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Artisan artisan = resolveArtisan(principal);
        productService.deleteProductForArtisan(artisan, id);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @GetMapping("/products/{id}/gem-export")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> gemExport(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(productService.buildGemExportForArtisan(artisan, id));
    }

    @GetMapping("/inquiries")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listInquiries(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(inquiryOrderService.listSellerInquiries(artisan, status, page, size));
    }

    @GetMapping("/inquiries/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getInquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(Map.of("inquiry", inquiryOrderService.getArtisanInquiry(artisan, id)));
    }

    @PostMapping("/inquiries/{id}/respond")
    @Transactional
    public ResponseEntity<Map<String, Object>> respondInquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody RespondInquiryRequest body
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(inquiryOrderService.sellerRespond(artisan, id, body));
    }

    @GetMapping("/orders")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(inquiryOrderService.listSellerOrders(artisan, status, page, size));
    }

    @GetMapping("/orders/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(Map.of("order", inquiryOrderService.getArtisanOrder(artisan, id)));
    }

    @PatchMapping("/orders/{id}/status")
    @Transactional
    public ResponseEntity<Map<String, Object>> updateOrderStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest req
    ) {
        Artisan artisan = resolveArtisan(principal);
        return ResponseEntity.ok(Map.of("order", inquiryOrderService.updateOrderStatusForArtisan(artisan, id, req.status())));
    }

    @GetMapping("/messages/threads")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listMessageThreads(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Artisan artisan = resolveArtisan(principal);
        List<ChatMessage> all = messageRepository.findByArtisanIdOrderByCreatedAtAsc(artisan.getId())
                .stream()
                .filter(m -> !selfDealingPolicy.isSelfChat(m))
                .toList();
        Map<Long, List<ChatMessage>> byBuyer = all.stream()
                .filter(m -> m.getBuyer() != null)
                .collect(Collectors.groupingBy(m -> m.getBuyer().getId(), LinkedHashMap::new, Collectors.toList()));

        List<Map<String, Object>> threads = new ArrayList<>();
        for (Map.Entry<Long, List<ChatMessage>> entry : byBuyer.entrySet()) {
            List<ChatMessage> msgs = entry.getValue();
            ChatMessage last = msgs.getLast();
            long unread = msgs.stream()
                    .filter(m -> "buyer".equalsIgnoreCase(m.getSenderRole()) && !m.isRead())
                    .count();
            Map<String, Object> t = new LinkedHashMap<>();
            t.put("threadId", last.getThreadId());
            t.put("buyerId", String.valueOf(entry.getKey()));
            t.put("buyerOrg", last.getBuyerOrg());
            t.put("unreadCount", unread);
            t.put("lastMessage", toSafeMessageDto(last));
            threads.add(t);
        }
        return ResponseEntity.ok(Map.of("threads", threads));
    }

    @GetMapping("/messages")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam Long buyerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Artisan artisan = resolveArtisan(principal);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Page<ChatMessage> result = messageRepository.findByArtisanIdAndBuyerIdOrderByCreatedAtAsc(
                artisan.getId(), buyerId, PageRequest.of(safePage, safeSize)
        );
        return ResponseEntity.ok(Map.of(
                "messages", result.getContent().stream().filter(m -> !selfDealingPolicy.isSelfChat(m)).map(this::toSafeMessageDto).toList(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "totalPages", result.getTotalPages()
        ));
    }

    @PostMapping("/messages")
    @Transactional
    public ResponseEntity<Map<String, Object>> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SellerMessageRequest req
    ) {
        Artisan artisan = resolveArtisan(principal);
        BuyerProfile buyer = buyerProfileRepository.findById(req.buyerId())
                .orElseThrow(() -> new ResourceNotFoundException("Buyer thread not found."));
        Long sellerUserId = artisan.getUser() != null ? artisan.getUser().getId() : null;
        Long buyerUserId = buyer.getUser() != null ? buyer.getUser().getId() : null;
        selfDealingPolicy.assertDifferentUsers(buyerUserId, sellerUserId);

        Product product = null;
        if (req.productId() != null) {
            product = productRepository.findByIdAndArtisanId(req.productId(), artisan.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        }
        LanguageCode lang = LanguageCode.en;
        if (req.language() != null && !req.language().isBlank()) {
            try {
                lang = LanguageCode.valueOf(req.language().trim().toLowerCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("language must be en, hi, or gu.");
            }
        }
        // Server-derived threadId — never trusted from the client
        String threadId = "thread-b" + buyer.getId() + "-a" + artisan.getId();
        ChatMessage saved = messageRepository.save(ChatMessage.builder()
                .threadId(threadId)
                .artisan(artisan)
                .artisanName(artisan.getName())
                .buyer(buyer)
                .buyerOrg(buyer.getBusinessName())
                .product(product)
                .productTitle(product != null ? product.getTitleEn() : null)
                .senderRole("seller")
                .senderName(artisan.getName())
                .text(req.text().trim())
                .language(lang)
                .read(false)
                .build());

        Map<String, Object> dto = toSafeMessageDto(saved);
        realtimeEventService.publishAfterCommit(() -> {
            realtimeEventService.sendToUser(sellerUserId, "message", dto);
            if (buyerUserId != null && !buyerUserId.equals(sellerUserId)) {
                realtimeEventService.sendToUser(buyerUserId, "message", dto);
            }
        });

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", dto));
    }

    @PostMapping("/messages/read")
    @Transactional
    public ResponseEntity<Map<String, Object>> markThreadRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Long> body
    ) {
        Artisan artisan = resolveArtisan(principal);
        Long buyerId = body.get("buyerId");
        if (buyerId == null) {
            throw new BadRequestException("buyerId is required.");
        }
        int marked = messageRepository.markThreadReadForSeller(artisan.getId(), buyerId);
        if (marked > 0) {
            Long sellerUserId = artisan.getUser() != null ? artisan.getUser().getId() : null;
            Long buyerUserId = buyerProfileRepository.findById(buyerId)
                    .map(b -> b.getUser() != null ? b.getUser().getId() : null)
                    .orElse(null);
            Map<String, Object> evt = Map.of(
                    "buyerId", String.valueOf(buyerId),
                    "artisanId", String.valueOf(artisan.getId()),
                    "readerRole", "seller"
            );
            realtimeEventService.publishAfterCommit(() -> {
                realtimeEventService.sendToUser(sellerUserId, "messages_read", evt);
                if (buyerUserId != null && !buyerUserId.equals(sellerUserId)) {
                    realtimeEventService.sendToUser(buyerUserId, "messages_read", evt);
                }
            });
        }
        return ResponseEntity.ok(Map.of("markedRead", marked));
    }

    @GetMapping("/notifications")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listNotifications(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Artisan artisan = resolveArtisan(principal);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Page<ArtisanNotification> result = notificationRepository.findByArtisanIdOrderByCreatedAtDesc(
                artisan.getId(), PageRequest.of(safePage, safeSize)
        );
        return ResponseEntity.ok(Map.of(
                "notifications", result.getContent().stream().map(mapper::toNotificationDto).toList(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "totalPages", result.getTotalPages()
        ));
    }

    @PostMapping("/notifications/{id}/read")
    @Transactional
    public ResponseEntity<Map<String, Object>> markNotificationRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Artisan artisan = resolveArtisan(principal);
        ArtisanNotification notif = notificationRepository.findByIdAndArtisanId(id, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        notif.setRead(true);
        notificationRepository.save(notif);
        return ResponseEntity.ok(Map.of("notification", mapper.toNotificationDto(notif)));
    }

    @GetMapping("/analytics")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getAnalytics(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Artisan artisan = resolveArtisan(principal);
        Long artisanId = artisan.getId();

        List<Product> products = productRepository.findByArtisanIdAndDeletedAtIsNullOrderByCreatedAtDesc(artisanId);
        List<MarketplaceOrder> orders = orderRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId);

        long totalViews = products.stream().mapToLong(Product::getViews).sum();
        long totalInquiries = products.stream().mapToLong(Product::getInquiriesCount).sum();
        BigDecimal totalOrderValue = orders.stream()
                .map(o -> o.getTotalAmount() == null ? BigDecimal.ZERO : o.getTotalAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        Map<String, Long> ordersByStatus = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            ordersByStatus.put(s.name(), orders.stream().filter(o -> o.getStatus() == s).count());
        }

        List<Map<String, Object>> topProducts = products.stream()
                .sorted(Comparator.comparingInt(Product::getViews).reversed())
                .limit(5)
                .map(p -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", String.valueOf(p.getId()));
                    row.put("titleEn", p.getTitleEn());
                    row.put("views", p.getViews());
                    row.put("inquiriesCount", p.getInquiriesCount());
                    row.put("price", p.getPrice().setScale(2, RoundingMode.HALF_UP));
                    return row;
                })
                .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("totalViews", totalViews);
        payload.put("totalInquiries", totalInquiries);
        payload.put("totalOrders", orders.size());
        payload.put("totalOrderValue", totalOrderValue);
        payload.put("monthlyRevenue", (artisan.getMonthlyRevenue() == null ? BigDecimal.ZERO : artisan.getMonthlyRevenue()).setScale(2, RoundingMode.HALF_UP));
        payload.put("ordersByStatus", ordersByStatus);
        payload.put("topProducts", topProducts);
        return ResponseEntity.ok(payload);
    }

    private Map<String, Object> toSafeMessageDto(ChatMessage m) {
        return mapper.toMessageDto(m);
    }

    private Artisan resolveArtisan(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        return profileService.ensureArtisanProfile(user);
    }
}
