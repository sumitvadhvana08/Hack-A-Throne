package com.kalasetu.api.service;

import com.kalasetu.api.dto.RespondInquiryRequest;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.BuyerInquiry;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.MarketplaceOrder;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.OrderStatus;
import com.kalasetu.api.exception.ConflictException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InquiryOrderServiceTest {

    @Mock
    private BuyerInquiryRepository inquiryRepository;
    @Mock
    private MarketplaceOrderRepository orderRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ArtisanNotificationRepository notificationRepository;
    @Mock
    private com.kalasetu.api.repository.ArtisanRepository artisanRepository;
    @Mock
    private RealtimeEventService realtimeEventService;

    private InquiryOrderService service;

    @BeforeEach
    void setUp() {
        MarketplaceDtoMapper mapper = new MarketplaceDtoMapper(new com.fasterxml.jackson.databind.ObjectMapper());
        service = new InquiryOrderService(inquiryRepository, orderRepository, productRepository, notificationRepository, artisanRepository, mapper, realtimeEventService, new SelfDealingPolicy());
    }

    @Test
    void buyerA_cannotReadBuyerB_inquiry() {
        BuyerProfile buyerA = BuyerProfile.builder().id(1L).businessName("A").contactPerson("A").build();
        BuyerProfile buyerB = BuyerProfile.builder().id(2L).businessName("B").contactPerson("B").build();
        BuyerInquiry inqB = BuyerInquiry.builder().id(10L).buyer(buyerB).status("new").build();

        when(inquiryRepository.findById(10L)).thenReturn(Optional.of(inqB));

        assertThrows(AccessDeniedException.class, () -> service.getBuyerInquiry(buyerA, 10L));
    }

    @Test
    void acceptCounteredInquiry_createsSingleOrder() {
        BuyerProfile buyer = BuyerProfile.builder().id(1L).businessName("Org").contactPerson("Ananya").build();
        Artisan artisan = Artisan.builder().id(5L).name("Meera").build();
        Product product = Product.builder().id(9L).titleEn("Silk Saree").imageUrl("").artisan(artisan).build();
        BuyerInquiry inq = BuyerInquiry.builder()
                .id(10L)
                .buyer(buyer)
                .artisan(artisan)
                .artisanName("Meera")
                .product(product)
                .productTitle("Silk Saree")
                .productImage("")
                .organization("Org")
                .quantity(5)
                .offeredPricePerUnit(new BigDecimal("1000"))
                .counterPricePerUnit(new BigDecimal("1100"))
                .status("countered")
                .history(new ArrayList<>())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        when(inquiryRepository.findById(10L)).thenReturn(Optional.of(inq));
        when(inquiryRepository.save(any(BuyerInquiry.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.findByInquiryId(10L)).thenReturn(Optional.empty());
        when(orderRepository.save(any(MarketplaceOrder.class))).thenAnswer(inv -> {
            MarketplaceOrder o = inv.getArgument(0);
            o.setId(99L);
            o.setCreatedAt(Instant.now());
            o.setUpdatedAt(Instant.now());
            return o;
        });
        when(notificationRepository.save(any(com.kalasetu.api.entity.ArtisanNotification.class))).thenAnswer(inv -> {
            com.kalasetu.api.entity.ArtisanNotification n = inv.getArgument(0);
            n.setId(77L);
            n.setCreatedAt(Instant.now());
            return n;
        });

        Map<String, Object> result = service.buyerRespond(
                buyer, 10L, new RespondInquiryRequest("ACCEPT", null, null, "Agreed")
        );

        assertNotNull(result.get("createdOrder"));
        assertEquals("accepted", inq.getStatus());
        verify(orderRepository, times(1)).save(any(MarketplaceOrder.class));
        verify(notificationRepository, times(1)).save(any());
    }

    @Test
    void doubleAccept_throwsConflict() {
        BuyerProfile buyer = BuyerProfile.builder().id(1L).build();
        BuyerInquiry inq = BuyerInquiry.builder().id(10L).buyer(buyer).status("accepted").build();

        when(inquiryRepository.findById(10L)).thenReturn(Optional.of(inq));

        assertThrows(ConflictException.class, () ->
                service.buyerRespond(buyer, 10L, new RespondInquiryRequest("ACCEPT", null, null, null))
        );
        verify(orderRepository, never()).save(any());
    }

    @Test
    void respondWhenNew_throwsConflict() {
        BuyerProfile buyer = BuyerProfile.builder().id(1L).build();
        BuyerInquiry inq = BuyerInquiry.builder().id(10L).buyer(buyer).status("new").build();

        when(inquiryRepository.findById(10L)).thenReturn(Optional.of(inq));

        assertThrows(ConflictException.class, () ->
                service.buyerRespond(buyer, 10L, new RespondInquiryRequest("ACCEPT", null, null, null))
        );
    }

    @Test
    void buyerA_cannotReadBuyerB_order() {
        BuyerProfile buyerA = BuyerProfile.builder().id(1L).build();
        BuyerProfile buyerB = BuyerProfile.builder().id(2L).build();
        MarketplaceOrder ordB = MarketplaceOrder.builder().id(50L).buyer(buyerB).status(OrderStatus.confirmed).build();

        when(orderRepository.findById(50L)).thenReturn(Optional.of(ordB));

        assertThrows(AccessDeniedException.class, () -> service.getBuyerOrder(buyerA, 50L));
    }
}
