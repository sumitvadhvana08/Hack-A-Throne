package com.kalasetu.api.service;

import com.kalasetu.api.dto.CreateInquiryRequest;
import com.kalasetu.api.dto.RespondInquiryRequest;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.ArtisanNotification;
import com.kalasetu.api.entity.BuyerInquiry;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.MarketplaceOrder;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.QuotationEvent;
import com.kalasetu.api.enums.OrderStatus;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ConflictException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InquiryOrderService {

    private final BuyerInquiryRepository inquiryRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ArtisanNotificationRepository notificationRepository;
    private final ArtisanRepository artisanRepository;
    private final MarketplaceDtoMapper mapper;
    private final RealtimeEventService realtimeEventService;
    private final SelfDealingPolicy selfDealingPolicy;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listBuyerInquiries(BuyerProfile buyer, String statusFilter) {
        List<BuyerInquiry> list = inquiryRepository.findByBuyerIdOrderByCreatedAtDesc(buyer.getId());
        if (statusFilter != null && !statusFilter.isBlank() && !"all".equalsIgnoreCase(statusFilter)) {
            String normalized = statusFilter.trim().toLowerCase();
            list = list.stream().filter(i -> normalized.equals(i.getStatus())).toList();
        }
        return list.stream().map(mapper::toInquiryDto).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listInquiries(Long artisanId) {
        List<BuyerInquiry> list = artisanId != null
                ? inquiryRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId)
                : inquiryRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(mapper::toInquiryDto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getBuyerInquiry(BuyerProfile buyer, Long inquiryId) {
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        assertBuyerOwnsInquiry(buyer, inq);
        return mapper.toInquiryDto(inq);
    }

    @Transactional
    public Map<String, Object> createInquiry(BuyerProfile buyer, CreateInquiryRequest req) {
        Product product = productRepository.findById(req.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));

        if (!product.isPublished()) {
            throw new ConflictException("This product is not currently available for quotations.");
        }
        Long buyerUserId = buyer.getUser() != null ? buyer.getUser().getId() : null;
        selfDealingPolicy.assertNotOwnProduct(buyerUserId, product);
        if (req.quantity() < product.getMoq()) {
            throw new BadRequestException("Quantity must be at least the product MOQ of " + product.getMoq() + " units.");
        }

        String deliveryLocation = (req.deliveryLocation() != null && !req.deliveryLocation().isBlank())
                ? req.deliveryLocation().trim()
                : (buyer.getLocation() != null && !buyer.getLocation().isBlank() ? buyer.getLocation() : "India");

        String titleEn = product.getTitleEn() != null ? product.getTitleEn() : "Craft Item";
        String titleHi = product.getTitleHi() != null ? product.getTitleHi() : titleEn;
        String buyerName = buyer.getContactPerson() != null && !buyer.getContactPerson().isBlank()
                ? buyer.getContactPerson().trim() : "Buyer";
        String organization = buyer.getBusinessName() != null && !buyer.getBusinessName().isBlank()
                ? buyer.getBusinessName().trim() : buyerName;

        BuyerInquiry inq = BuyerInquiry.builder()
                .product(product)
                .productTitle(titleEn)
                .productImage(product.getImageUrl())
                .artisan(product.getArtisan())
                .artisanName(product.getArtisanName() != null ? product.getArtisanName() : "Artisan")
                .buyer(buyer)
                .buyerName(buyerName)
                .organization(organization)
                .buyerType(req.buyerType() != null && !req.buyerType().isBlank() ? req.buyerType().trim() : "b2b_retailer")
                .quantity(req.quantity())
                .offeredPricePerUnit(req.offeredPricePerUnit())
                .deliveryLocation(deliveryLocation)
                .requiredByDate(req.requiredByDate())
                .message(req.message().trim())
                .status("new")
                .build();

        inq.getHistory().add(QuotationEvent.builder()
                .inquiry(inq)
                .actor("buyer")
                .action("Submitted bulk quotation request")
                .pricePerUnit(req.offeredPricePerUnit())
                .note(req.message().trim())
                .build());

        BuyerInquiry saved = inquiryRepository.save(inq);
        // Atomic counter update avoids @Version conflicts or NULL version issues on legacy rows
        productRepository.incrementInquiriesCount(product.getId());

        Map<String, String> notifMessages = new LinkedHashMap<>();
        notifMessages.put("en", "New RFQ for " + titleEn + " (" + req.quantity() + " units)");
        notifMessages.put("hi", titleHi + " के लिए नया ऑर्डर पूछताछ");
        notifMessages.put("gu", titleEn + " માટે નવી પૂછપરછ");

        ArtisanNotification notif = notificationRepository.save(ArtisanNotification.builder()
                .artisan(product.getArtisan())
                .type("inquiry")
                .titleKey("newInquiry")
                .messagesJson(mapper.toJson(notifMessages))
                .build());

        Map<String, Object> inqDto = mapper.toInquiryDto(saved);
        Map<String, Object> notifDto = mapper.toNotificationDto(notif);
        Long sellerUserId = product.getArtisan().getUser() != null ? product.getArtisan().getUser().getId() : null;
        realtimeEventService.publishAfterCommit(() -> {
            sendPair(buyerUserId, sellerUserId, "inquiry_updated", inqDto);
            realtimeEventService.sendToUser(sellerUserId, "notification", notifDto);
        });

        return inqDto;
    }

    /**
     * Buyer response state machine: ONLY valid when inquiry status is "countered".
     */
    @Transactional
    public Map<String, Object> buyerRespond(BuyerProfile buyer, Long inquiryId, RespondInquiryRequest req) {
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        assertBuyerOwnsInquiry(buyer, inq);
        Long buyerUserId = buyer.getUser() != null ? buyer.getUser().getId() : null;
        selfDealingPolicy.assertNotOwnArtisan(buyerUserId, inq.getArtisan());

        String targetStatus = normalizeAction(req.action());
        if ("accepted".equals(inq.getStatus())) {
            throw new ConflictException("This quotation has already been accepted.");
        }
        if ("declined".equals(inq.getStatus())) {
            throw new ConflictException("This quotation has already been declined.");
        }
        if (!"countered".equals(inq.getStatus())) {
            throw new ConflictException("Buyer can only respond when the seller has sent a counter-offer.");
        }
        return applyTransition(inq, "buyer", targetStatus, req.counterPricePerUnit(), req.productionTimelineDays(), req.note());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getArtisanInquiry(Artisan artisan, Long inquiryId) {
        BuyerInquiry inq = inquiryRepository.findByIdAndArtisanId(inquiryId, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        return mapper.toInquiryDto(inq);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listArtisanOrders(Long artisanId) {
        return orderRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId)
                .stream().map(mapper::toOrderDto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listSellerInquiries(Artisan artisan, String statusFilter, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        PageRequest pageable = PageRequest.of(safePage, safeSize);
        Page<BuyerInquiry> result = (statusFilter != null && !statusFilter.isBlank() && !"all".equalsIgnoreCase(statusFilter))
                ? inquiryRepository.findByArtisanIdAndStatusOrderByCreatedAtDesc(artisan.getId(), statusFilter.trim().toLowerCase(), pageable)
                : inquiryRepository.findByArtisanIdOrderByCreatedAtDesc(artisan.getId(), pageable);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("inquiries", result.getContent().stream().map(mapper::toInquiryDto).toList());
        res.put("page", result.getNumber());
        res.put("size", result.getSize());
        res.put("totalElements", result.getTotalElements());
        res.put("totalPages", result.getTotalPages());
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listSellerOrders(Artisan artisan, String statusFilter, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        PageRequest pageable = PageRequest.of(safePage, safeSize);
        Page<MarketplaceOrder> result;
        if (statusFilter != null && !statusFilter.isBlank() && !"all".equalsIgnoreCase(statusFilter)) {
            OrderStatus st;
            try {
                st = OrderStatus.valueOf(statusFilter.trim().toLowerCase());
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid order status: " + statusFilter);
            }
            result = orderRepository.findByArtisanIdAndStatusOrderByCreatedAtDesc(artisan.getId(), st, pageable);
        } else {
            result = orderRepository.findByArtisanIdOrderByCreatedAtDesc(artisan.getId(), pageable);
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("orders", result.getContent().stream().map(mapper::toOrderDto).toList());
        res.put("page", result.getNumber());
        res.put("size", result.getSize());
        res.put("totalElements", result.getTotalElements());
        res.put("totalPages", result.getTotalPages());
        return res;
    }

    @Transactional
    public Map<String, Object> updateOrderStatusForArtisan(Artisan artisan, Long orderId, String nextStatusRaw) {
        MarketplaceOrder order = orderRepository.findByIdAndArtisanId(orderId, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        OrderStatus next;
        try {
            next = OrderStatus.valueOf(nextStatusRaw.trim().toLowerCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("status must be confirmed, in_production, shipped, or completed.");
        }
        OrderStatus current = order.getStatus();
        if (current == next) {
            return mapper.toOrderDto(order);
        }
        boolean allowed = switch (current) {
            case confirmed -> next == OrderStatus.in_production || next == OrderStatus.shipped;
            case in_production -> next == OrderStatus.shipped || next == OrderStatus.completed;
            case shipped -> next == OrderStatus.completed;
            case completed -> false;
        };
        if (!allowed) {
            throw new ConflictException("Invalid order status transition from " + current + " to " + next + ".");
        }
        order.setStatus(next);
        MarketplaceOrder saved = orderRepository.save(order);

        if (next == OrderStatus.completed) {
            artisan.setCompletedOrders(artisan.getCompletedOrders() + 1);
            BigDecimal currentRev = artisan.getMonthlyRevenue() == null ? BigDecimal.ZERO : artisan.getMonthlyRevenue();
            BigDecimal orderAmt = saved.getTotalAmount() == null ? BigDecimal.ZERO : saved.getTotalAmount();
            artisan.setMonthlyRevenue(currentRev.add(orderAmt));
            artisanRepository.save(artisan);
        }

        ArtisanNotification notif = notificationRepository.save(ArtisanNotification.builder()
                .artisan(artisan)
                .type("order")
                .titleKey("orderStatusUpdated")
                .messagesJson(mapper.toJson(Map.of(
                        "en", "Order " + saved.getOrderNumber() + " moved to " + next.name(),
                        "hi", "ऑर्डर " + saved.getOrderNumber() + " की स्थिति " + next.name() + " हुई"
                )))
                .build());

        Map<String, Object> orderDto = mapper.toOrderDto(saved);
        Map<String, Object> notifDto = mapper.toNotificationDto(notif);
        Long sellerUserId = artisan.getUser() != null ? artisan.getUser().getId() : null;
        Long buyerUserId = saved.getBuyer() != null && saved.getBuyer().getUser() != null
                ? saved.getBuyer().getUser().getId() : null;
        realtimeEventService.publishAfterCommit(() -> {
            sendPair(buyerUserId, sellerUserId, "order_updated", orderDto);
            realtimeEventService.sendToUser(sellerUserId, "notification", notifDto);
        });

        return orderDto;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getArtisanOrder(Artisan artisan, Long orderId) {
        MarketplaceOrder order = orderRepository.findByIdAndArtisanId(orderId, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        return mapper.toOrderDto(order);
    }

    /**
     * Dispatches inquiry response based on actual record ownership (buyer side vs seller side),
     * so a seller who sent an RFQ to another artisan can accept/decline the counter-offer as buyer.
     * Self-dealing is always blocked.
     */
    @Transactional
    public Map<String, Object> respondByOwner(Artisan ownArtisan, BuyerProfile ownBuyer, Long inquiryId, RespondInquiryRequest req) {
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        Long userId = ownBuyer != null && ownBuyer.getUser() != null
                ? ownBuyer.getUser().getId()
                : (ownArtisan != null && ownArtisan.getUser() != null ? ownArtisan.getUser().getId() : null);
        Long artisanOwnerId = inq.getArtisan() != null && inq.getArtisan().getUser() != null
                ? inq.getArtisan().getUser().getId() : null;
        Long buyerOwnerId = inq.getBuyer() != null && inq.getBuyer().getUser() != null
                ? inq.getBuyer().getUser().getId() : null;

        selfDealingPolicy.assertDifferentUsers(buyerOwnerId, artisanOwnerId);

        if (ownArtisan != null && inq.getArtisan() != null && inq.getArtisan().getId().equals(ownArtisan.getId())) {
            return sellerRespond(ownArtisan, inquiryId, req);
        }
        if (ownBuyer != null && inq.getBuyer() != null && inq.getBuyer().getId().equals(ownBuyer.getId())) {
            return buyerRespond(ownBuyer, inquiryId, req);
        }
        if (userId != null && userId.equals(buyerOwnerId)) {
            return buyerRespond(ownBuyer, inquiryId, req);
        }
        throw new ResourceNotFoundException("Quotation not found.");
    }

    /**
     * Reusable seller-side transition (returns 404 when owned by another artisan).
     */
    @Transactional
    public Map<String, Object> sellerRespond(Artisan artisan, Long inquiryId, RespondInquiryRequest req) {
        BuyerInquiry inq = inquiryRepository.findByIdAndArtisanId(inquiryId, artisan.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        Long sellerUserId = artisan.getUser() != null ? artisan.getUser().getId() : null;
        Long buyerUserId = inq.getBuyer() != null && inq.getBuyer().getUser() != null
                ? inq.getBuyer().getUser().getId() : null;
        selfDealingPolicy.assertDifferentUsers(buyerUserId, sellerUserId);
        String targetStatus = normalizeAction(req.action());
        if ("accepted".equals(inq.getStatus()) || "declined".equals(inq.getStatus())) {
            throw new ConflictException("Cannot modify a closed quotation (status: " + inq.getStatus() + ").");
        }
        return applyTransition(inq, "seller", targetStatus, req.counterPricePerUnit(), req.productionTimelineDays(), req.note());
    }

    /**
     * Reusable seller-side transition (for future seller endpoints and dev-only simulator).
     */
    @Transactional
    public Map<String, Object> sellerRespond(Long inquiryId, RespondInquiryRequest req) {
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        String targetStatus = normalizeAction(req.action());
        if ("accepted".equals(inq.getStatus()) || "declined".equals(inq.getStatus())) {
            throw new ConflictException("Cannot modify a closed quotation (status: " + inq.getStatus() + ").");
        }
        return applyTransition(inq, "seller", targetStatus, req.counterPricePerUnit(), req.productionTimelineDays(), req.note());
    }

    private Map<String, Object> applyTransition(
            BuyerInquiry inq,
            String actor,
            String status,
            BigDecimal counterPrice,
            Integer timelineDays,
            String note
    ) {
        if ("countered".equals(status) && (counterPrice == null || counterPrice.signum() <= 0)) {
            throw new BadRequestException("A positive counterPricePerUnit is required when countering.");
        }

        inq.setStatus(status);
        if (note != null && !note.isBlank()) {
            inq.setArtisanResponse(note.trim());
        }
        if (counterPrice != null && counterPrice.signum() > 0) {
            inq.setCounterPricePerUnit(counterPrice);
        }
        if (timelineDays != null && timelineDays > 0) {
            inq.setProductionTimelineDays(timelineDays);
        }

        inq.getHistory().add(QuotationEvent.builder()
                .inquiry(inq)
                .actor(actor)
                .action(actor.equals("buyer") ? "Buyer " + status + " quotation" : "Seller " + status + " quotation")
                .pricePerUnit(counterPrice != null ? counterPrice : inq.getOfferedPricePerUnit())
                .note(note)
                .build());

        BuyerInquiry saved = inquiryRepository.save(inq);

        Map<String, Object> result = new LinkedHashMap<>();
        Map<String, Object> inqDto = mapper.toInquiryDto(saved);
        result.put("inquiry", inqDto);

        Long buyerUserId = saved.getBuyer() != null && saved.getBuyer().getUser() != null
                ? saved.getBuyer().getUser().getId() : null;
        Long sellerUserId = saved.getArtisan().getUser() != null ? saved.getArtisan().getUser().getId() : null;
        Map<String, Object> orderDtoRef = null;
        Map<String, Object> notifDtoRef = null;

        if ("accepted".equals(status)) {
            // Final transactional self-dealing guard before creating an order
            selfDealingPolicy.assertDifferentUsers(buyerUserId, sellerUserId);
            if (orderRepository.findByInquiryId(saved.getId()).isPresent()) {
                throw new ConflictException("An order already exists for this quotation.");
            }
            BigDecimal unitPrice = saved.getCounterPricePerUnit() != null
                    ? saved.getCounterPricePerUnit()
                    : saved.getOfferedPricePerUnit();
            String orderNumber = "KS-ORD-" + LocalDate.now().getYear() + "-"
                    + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

            MarketplaceOrder order = orderRepository.save(MarketplaceOrder.builder()
                    .orderNumber(orderNumber)
                    .inquiry(saved)
                    .product(saved.getProduct())
                    .productTitle(saved.getProductTitle())
                    .productImage(saved.getProductImage())
                    .artisan(saved.getArtisan())
                    .artisanName(saved.getArtisanName())
                    .buyer(saved.getBuyer())
                    .buyerOrganization(saved.getOrganization())
                    .quantity(saved.getQuantity())
                    .unitPrice(unitPrice)
                    .totalAmount(unitPrice.multiply(BigDecimal.valueOf(saved.getQuantity())))
                    .deliveryLocation(saved.getDeliveryLocation() != null ? saved.getDeliveryLocation() : "India")
                    .status(OrderStatus.confirmed)
                    .build());

            ArtisanNotification notif = notificationRepository.save(ArtisanNotification.builder()
                    .artisan(saved.getArtisan())
                    .type("order")
                    .titleKey("orderConfirmed")
                    .messagesJson(mapper.toJson(Map.of(
                            "en", "Order " + order.getOrderNumber() + " confirmed!",
                            "hi", "ऑर्डर " + order.getOrderNumber() + " पक्का हो गया!",
                            "gu", "ઓર્ડર " + order.getOrderNumber() + " કન્ફર્મ થયો!"
                    )))
                    .build());

            orderDtoRef = mapper.toOrderDto(order);
            notifDtoRef = mapper.toNotificationDto(notif);
            result.put("createdOrder", orderDtoRef);
        }

        final Map<String, Object> orderDto = orderDtoRef;
        final Map<String, Object> notifDto = notifDtoRef;
        realtimeEventService.publishAfterCommit(() -> {
            sendPair(buyerUserId, sellerUserId, "inquiry_updated", inqDto);
            if (orderDto != null) sendPair(buyerUserId, sellerUserId, "order_updated", orderDto);
            if (notifDto != null) realtimeEventService.sendToUser(sellerUserId, "notification", notifDto);
        });
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listBuyerOrders(BuyerProfile buyer) {
        return orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyer.getId())
                .stream().map(mapper::toOrderDto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getBuyerOrder(BuyerProfile buyer, Long orderId) {
        MarketplaceOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        if (order.getBuyer() == null || !order.getBuyer().getId().equals(buyer.getId())) {
            throw new AccessDeniedException("You do not have permission to view this order.");
        }
        return mapper.toOrderDto(order);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream().map(mapper::toOrderDto).toList();
    }

    @Transactional
    public Map<String, Object> updateOrderStatus(Long id, String statusRaw) {
        MarketplaceOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        order.setStatus(OrderStatus.valueOf(statusRaw.trim().toLowerCase()));
        MarketplaceOrder saved = orderRepository.save(order);
        Map<String, Object> orderDto = mapper.toOrderDto(saved);
        Long sellerUserId = saved.getArtisan().getUser() != null ? saved.getArtisan().getUser().getId() : null;
        Long buyerUserId = saved.getBuyer() != null && saved.getBuyer().getUser() != null
                ? saved.getBuyer().getUser().getId() : null;
        realtimeEventService.publishAfterCommit(() -> sendPair(buyerUserId, sellerUserId, "order_updated", orderDto));
        return orderDto;
    }

    private void sendPair(Long buyerUserId, Long sellerUserId, String eventName, Object payload) {
        realtimeEventService.sendToUser(buyerUserId, eventName, payload);
        if (sellerUserId != null && !sellerUserId.equals(buyerUserId)) {
            realtimeEventService.sendToUser(sellerUserId, eventName, payload);
        }
    }

    private void assertBuyerOwnsInquiry(BuyerProfile buyer, BuyerInquiry inq) {
        if (inq.getBuyer() == null || !inq.getBuyer().getId().equals(buyer.getId())) {
            throw new AccessDeniedException("You do not have permission to access this quotation.");
        }
    }

    private String normalizeAction(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Action is required (ACCEPT, COUNTER, or DECLINE).");
        }
        return switch (raw.trim().toUpperCase()) {
            case "ACCEPT", "ACCEPTED" -> "accepted";
            case "COUNTER", "COUNTERED" -> "countered";
            case "DECLINE", "DECLINED" -> "declined";
            default -> throw new BadRequestException("Invalid action. Use ACCEPT, COUNTER, or DECLINE.");
        };
    }
}
