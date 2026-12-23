package com.kalasetu.api.service;

import com.kalasetu.api.entity.ArtisanNotification;
import com.kalasetu.api.entity.BuyerInquiry;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.MarketplaceOrder;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.QuotationEvent;
import com.kalasetu.api.enums.OrderStatus;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class InquiryOrderService {

    private final BuyerInquiryRepository inquiryRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ArtisanNotificationRepository notificationRepository;
    private final MarketplaceDtoMapper mapper;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listInquiries(Long artisanId) {
        List<BuyerInquiry> list = artisanId != null
                ? inquiryRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId)
                : inquiryRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(mapper::toInquiryDto).toList();
    }

    @Transactional
    public Map<String, Object> createInquiry(BuyerProfile buyer, Map<String, Object> body) {
        Long productId = Long.valueOf(String.valueOf(body.get("productId")));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));

        int quantity = Math.max(1, Integer.parseInt(String.valueOf(body.get("quantity"))));
        BigDecimal offered = new BigDecimal(String.valueOf(body.get("offeredPricePerUnit")));
        if (offered.signum() <= 0) {
            throw new BadRequestException("Offered price must be positive.");
        }

        String buyerName = String.valueOf(body.getOrDefault("buyerName", buyer.getContactPerson()));
        String org = String.valueOf(body.getOrDefault("organization", buyer.getBusinessName()));
        String message = String.valueOf(body.getOrDefault("message", "Interested in ordering this handcrafted item."));
        String deliveryLocation = String.valueOf(body.getOrDefault("deliveryLocation", buyer.getLocation() != null ? buyer.getLocation() : "India"));

        BuyerInquiry inq = BuyerInquiry.builder()
                .product(product)
                .productTitle(product.getTitleEn())
                .productImage(product.getImageUrl())
                .artisan(product.getArtisan())
                .artisanName(product.getArtisanName())
                .buyer(buyer)
                .buyerName(buyerName)
                .organization(org)
                .buyerType(String.valueOf(body.getOrDefault("buyerType", "b2b_retailer")))
                .quantity(quantity)
                .offeredPricePerUnit(offered)
                .deliveryLocation(deliveryLocation)
                .requiredByDate(parseDate(body.get("requiredByDate")))
                .message(message)
                .status("new")
                .build();

        inq.getHistory().add(QuotationEvent.builder()
                .inquiry(inq)
                .actor("buyer")
                .action("Submitted bulk quotation request")
                .pricePerUnit(offered)
                .note(message)
                .build());

        BuyerInquiry saved = inquiryRepository.save(inq);
        product.setInquiriesCount(product.getInquiriesCount() + 1);
        productRepository.save(product);

        notificationRepository.save(ArtisanNotification.builder()
                .artisan(product.getArtisan())
                .type("inquiry")
                .titleKey("newInquiry")
                .messagesJson(mapper.toJson(Map.of(
                        "en", "New RFQ for " + product.getTitleEn() + " (" + quantity + " units)",
                        "hi", product.getTitleHi() + " के लिए नया ऑर्डर पूछताछ",
                        "gu", product.getTitleEn() + " માટે નવી પૂછપરછ"
                )))
                .build());

        return mapper.toInquiryDto(saved);
    }

    @Transactional
    public Map<String, Object> respondInquiry(Long id, Map<String, Object> body) {
        BuyerInquiry inq = inquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));

        String status = String.valueOf(body.getOrDefault("status", "countered")).toLowerCase();
        String actor = String.valueOf(body.getOrDefault("actor", "seller")).toLowerCase();
        String note = body.get("artisanResponse") instanceof String s ? s : null;
        BigDecimal counterPrice = body.get("counterPricePerUnit") != null
                ? new BigDecimal(String.valueOf(body.get("counterPricePerUnit")))
                : null;

        if (!List.of("countered", "accepted", "declined").contains(status)) {
            throw new BadRequestException("Invalid status transition.");
        }

        inq.setStatus(status);
        if (note != null) inq.setArtisanResponse(note);
        if (counterPrice != null && counterPrice.signum() > 0) inq.setCounterPricePerUnit(counterPrice);
        if (body.get("productionTimelineDays") instanceof Number n) {
            inq.setProductionTimelineDays(n.intValue());
        }

        inq.getHistory().add(QuotationEvent.builder()
                .inquiry(inq)
                .actor(actor)
                .action("Status updated to " + status)
                .pricePerUnit(counterPrice != null ? counterPrice : inq.getOfferedPricePerUnit())
                .note(note)
                .build());

        BuyerInquiry saved = inquiryRepository.save(inq);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("inquiry", mapper.toInquiryDto(saved));

        if ("accepted".equals(status) && orderRepository.findByInquiryId(saved.getId()).isEmpty()) {
            BigDecimal unitPrice = saved.getCounterPricePerUnit() != null
                    ? saved.getCounterPricePerUnit()
                    : saved.getOfferedPricePerUnit();
            MarketplaceOrder order = orderRepository.save(MarketplaceOrder.builder()
                    .orderNumber("KS-ORD-" + LocalDate.now().getYear() + "-" + ThreadLocalRandom.current().nextInt(1000, 9999))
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

    private LocalDate parseDate(Object val) {
        if (val instanceof String s && !s.isBlank()) {
            try { return LocalDate.parse(s); } catch (Exception ignored) {}
        }
        return null;
    }
}
