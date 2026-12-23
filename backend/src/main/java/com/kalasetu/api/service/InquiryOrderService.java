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
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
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
    private final MarketplaceDtoMapper mapper;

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
        if (req.quantity() < product.getMoq()) {
            throw new BadRequestException("Quantity must be at least the product MOQ of " + product.getMoq() + " units.");
        }

        String deliveryLocation = (req.deliveryLocation() != null && !req.deliveryLocation().isBlank())
                ? req.deliveryLocation().trim()
                : (buyer.getLocation() != null && !buyer.getLocation().isBlank() ? buyer.getLocation() : "India");

        BuyerInquiry inq = BuyerInquiry.builder()
                .product(product)
                .productTitle(product.getTitleEn())
                .productImage(product.getImageUrl())
                .artisan(product.getArtisan())
                .artisanName(product.getArtisanName())
                .buyer(buyer)
                .buyerName(buyer.getContactPerson())
                .organization(buyer.getBusinessName())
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
        product.setInquiriesCount(product.getInquiriesCount() + 1);
        productRepository.save(product);

        notificationRepository.save(ArtisanNotification.builder()
                .artisan(product.getArtisan())
                .type("inquiry")
                .titleKey("newInquiry")
                .messagesJson(mapper.toJson(Map.of(
                        "en", "New RFQ for " + product.getTitleEn() + " (" + req.quantity() + " units)",
                        "hi", product.getTitleHi() + " के लिए नया ऑर्डर पूछताछ",
                        "gu", product.getTitleEn() + " માટે નવી પૂછપરછ"
                )))
                .build());

        return mapper.toInquiryDto(saved);
    }

    /**
     * Buyer response state machine: ONLY valid when inquiry status is "countered".
     */
    @Transactional
    public Map<String, Object> buyerRespond(BuyerProfile buyer, Long inquiryId, RespondInquiryRequest req) {
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        assertBuyerOwnsInquiry(buyer, inq);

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
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        if (inq.getArtisan() == null || !inq.getArtisan().getId().equals(artisan.getId())) {
            throw new AccessDeniedException("You do not have permission to access this quotation.");
        }
        return mapper.toInquiryDto(inq);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listArtisanOrders(Long artisanId) {
        return orderRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId)
                .stream().map(mapper::toOrderDto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getArtisanOrder(Artisan artisan, Long orderId) {
        MarketplaceOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        if (order.getArtisan() == null || !order.getArtisan().getId().equals(artisan.getId())) {
            throw new AccessDeniedException("You do not have permission to view this order.");
        }
        return mapper.toOrderDto(order);
    }

    /**
     * Reusable seller-side transition (checks artisan ownership when called by authenticated seller).
     */
    @Transactional
    public Map<String, Object> sellerRespond(Artisan artisan, Long inquiryId, RespondInquiryRequest req) {
        BuyerInquiry inq = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        if (inq.getArtisan() == null || !inq.getArtisan().getId().equals(artisan.getId())) {
            throw new AccessDeniedException("You do not have permission to respond to this quotation.");
        }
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
        result.put("inquiry", mapper.toInquiryDto(saved));

        if ("accepted".equals(status)) {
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

            notificationRepository.save(ArtisanNotification.builder()
                    .artisan(saved.getArtisan())
                    .type("order")
                    .titleKey("orderConfirmed")
                    .messagesJson(mapper.toJson(Map.of(
                            "en", "Order " + order.getOrderNumber() + " confirmed!",
                            "hi", "ऑर्डर " + order.getOrderNumber() + " पक्का हो गया!",
                            "gu", "ઓર્ડર " + order.getOrderNumber() + " કન્ફર્મ થયો!"
                    )))
                    .build());

            result.put("createdOrder", mapper.toOrderDto(order));
        }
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
        return mapper.toOrderDto(orderRepository.save(order));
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
