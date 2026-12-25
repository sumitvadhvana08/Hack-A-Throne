package com.kalasetu.api.controller;

import com.kalasetu.api.config.CorsConfig;
import com.kalasetu.api.config.SecurityConfig;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.OrderStatus;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.ConflictException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.CustomUserDetailsService;
import com.kalasetu.api.security.JwtAuthenticationFilter;
import com.kalasetu.api.security.OAuth2AuthenticationFailureHandler;
import com.kalasetu.api.security.OAuth2AuthenticationSuccessHandler;
import com.kalasetu.api.security.OAuth2RoleCookieFilter;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.InquiryOrderService;
import com.kalasetu.api.service.JwtService;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import com.kalasetu.api.service.ProductService;
import com.kalasetu.api.service.ProfileService;
import com.kalasetu.api.service.RealtimeEventService;
import com.kalasetu.api.service.SelfDealingPolicy;
import com.kalasetu.api.service.ai.LocalImageStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SellerController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        LocalImageStorageService.class,
        JwtAuthenticationFilter.class,
        OAuth2RoleCookieFilter.class
})
class SellerSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private UserRepository userRepository;
    @MockitoBean private ArtisanRepository artisanRepository;
    @MockitoBean private BuyerProfileRepository buyerProfileRepository;
    @MockitoBean private ProductRepository productRepository;
    @MockitoBean private BuyerInquiryRepository inquiryRepository;
    @MockitoBean private MarketplaceOrderRepository orderRepository;
    @MockitoBean private ChatMessageRepository messageRepository;
    @MockitoBean private ArtisanNotificationRepository notificationRepository;
    @MockitoBean private ProfileService profileService;
    @MockitoBean private ProductService productService;
    @MockitoBean private InquiryOrderService inquiryOrderService;
    @MockitoBean private MarketplaceDtoMapper mapper;
    @MockitoBean private RealtimeEventService realtimeEventService;
    @MockitoBean private SelfDealingPolicy selfDealingPolicy;
    @MockitoBean private JwtService jwtService;
    @MockitoBean private CustomUserDetailsService userDetailsService;
    @MockitoBean private OAuth2AuthenticationSuccessHandler oAuth2SuccessHandler;
    @MockitoBean private OAuth2AuthenticationFailureHandler oAuth2FailureHandler;

    private UsernamePasswordAuthenticationToken sellerAuth(long userId) {
        User user = User.builder().id(userId).email("seller" + userId + "@kalasetu.in").role(UserRole.SELLER).enabled(true).build();
        UserPrincipal principal = new UserPrincipal(user);
        return new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
    }

    @Test
    void unauthenticatedGets401() throws Exception {
        mockMvc.perform(get("/api/seller/dashboard"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/seller/products"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "BUYER")
    void buyerGets403OnSellerEndpoints() throws Exception {
        mockMvc.perform(get("/api/seller/dashboard"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/seller/products"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/seller/analytics"))
                .andExpect(status().isForbidden());
    }

    @Test
    void sellerGetsDashboardSummaryWithBigDecimalRevenue() throws Exception {
        User u = User.builder().id(10L).email("seller10@kalasetu.in").role(UserRole.SELLER).enabled(true).build();
        Artisan a = Artisan.builder().id(100L).user(u).name("Ramesh").cluster("Jaipur").monthlyRevenue(new BigDecimal("12500.50")).build();
        when(userRepository.findById(10L)).thenReturn(Optional.of(u));
        when(profileService.ensureArtisanProfile(u)).thenReturn(a);
        when(productRepository.countByArtisanIdAndDeletedAtIsNull(100L)).thenReturn(4L);
        when(productRepository.countByArtisanIdAndPublishedTrueAndDeletedAtIsNull(100L)).thenReturn(3L);
        when(inquiryRepository.countByArtisanIdAndStatus(100L, "new")).thenReturn(2L);
        when(inquiryRepository.countByArtisanIdAndStatus(100L, "countered")).thenReturn(1L);
        when(orderRepository.countByArtisanIdAndStatus(100L, OrderStatus.confirmed)).thenReturn(1L);
        when(orderRepository.countByArtisanIdAndStatus(100L, OrderStatus.in_production)).thenReturn(1L);
        when(orderRepository.countByArtisanIdAndStatus(100L, OrderStatus.shipped)).thenReturn(0L);
        when(orderRepository.countByArtisanIdAndStatus(100L, OrderStatus.completed)).thenReturn(5L);
        when(messageRepository.countByArtisanIdAndSenderRoleAndReadFalse(100L, "buyer")).thenReturn(2L);
        when(notificationRepository.countByArtisanIdAndReadFalse(100L)).thenReturn(1L);

        mockMvc.perform(get("/api/seller/dashboard").with(authentication(sellerAuth(10L))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalListings").value(4))
                .andExpect(jsonPath("$.activeListings").value(3))
                .andExpect(jsonPath("$.openInquiries").value(3))
                .andExpect(jsonPath("$.activeOrders").value(2))
                .andExpect(jsonPath("$.completedOrders").value(5))
                .andExpect(jsonPath("$.monthlyRevenue").value(12500.50));
    }

    @Test
    void sellerGets404OnOtherSellersProductId() throws Exception {
        User u = User.builder().id(11L).email("seller11@kalasetu.in").role(UserRole.SELLER).enabled(true).build();
        Artisan a = Artisan.builder().id(101L).user(u).name("Meera").cluster("Varanasi").build();
        when(userRepository.findById(11L)).thenReturn(Optional.of(u));
        when(profileService.ensureArtisanProfile(u)).thenReturn(a);
        when(productService.getSellerProduct(a, 999L))
                .thenThrow(new ResourceNotFoundException("Product not found."));

        mockMvc.perform(get("/api/seller/products/999").with(authentication(sellerAuth(11L))))
                .andExpect(status().isNotFound());
    }

    @Test
    void sellerGets409OnInvalidOrderTransition() throws Exception {
        User u = User.builder().id(12L).email("seller12@kalasetu.in").role(UserRole.SELLER).enabled(true).build();
        Artisan a = Artisan.builder().id(102L).user(u).name("Sukhram").cluster("Bastar").build();
        when(userRepository.findById(12L)).thenReturn(Optional.of(u));
        when(profileService.ensureArtisanProfile(u)).thenReturn(a);
        when(inquiryOrderService.updateOrderStatusForArtisan(any(), eq(55L), eq("confirmed")))
                .thenThrow(new ConflictException("Invalid order status transition."));

        mockMvc.perform(patch("/api/seller/orders/55/status")
                        .with(authentication(sellerAuth(12L)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"confirmed\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void sellerCanAdvanceConfirmedOrderToInProduction() throws Exception {
        User u = User.builder().id(13L).email("seller13@kalasetu.in").role(UserRole.SELLER).enabled(true).build();
        Artisan a = Artisan.builder().id(103L).user(u).name("Kiran").cluster("Kutch").build();
        when(userRepository.findById(13L)).thenReturn(Optional.of(u));
        when(profileService.ensureArtisanProfile(u)).thenReturn(a);
        when(inquiryOrderService.updateOrderStatusForArtisan(any(), eq(77L), eq("in_production")))
                .thenReturn(java.util.Map.of("id", "77", "status", "in_production"));

        mockMvc.perform(patch("/api/seller/orders/77/status")
                        .with(authentication(sellerAuth(13L)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"in_production\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.status").value("in_production"));
    }
}
