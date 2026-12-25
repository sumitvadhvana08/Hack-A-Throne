package com.kalasetu.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.dto.RegisterRequest;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.ProductStatus;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.repository.UserRoleRepository;
import com.kalasetu.api.service.EmailOtpService;
import com.kalasetu.api.service.EmailService;
import com.kalasetu.api.service.GoogleAuthService;
import com.kalasetu.api.service.RefreshTokenService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.otp.resend-cooldown-seconds=0",
        "spring.ai.google.genai.api-key=unconfigured",
        "kalasetu.ai.api-key="
})
class MultiRoleAndSelfDealingIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private UserRoleRepository userRoleRepository;
    @Autowired private ArtisanRepository artisanRepository;
    @Autowired private BuyerProfileRepository buyerProfileRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private EmailOtpService emailOtpService;
    @Autowired private GoogleAuthService googleAuthService;

    @MockitoBean private EmailService emailService;

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@kalasetu.test";
    }

    private String captureLastOtp(String email) {
        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
        verify(emailService, atLeastOnce()).sendOtpEmail(eq(email), captor.capture(), anyInt());
        List<String> all = captor.getAllValues();
        return all.getLast();
    }

    private record LoginTokens(String accessToken, Cookie refreshCookie, JsonNode body) {}

    private LoginTokens registerAndVerify(String email, String name, String password, UserRole role) throws Exception {
        reset(emailService);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", name,
                                "email", email,
                                "password", password,
                                "role", role.name()
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.purpose").value("REGISTER_VERIFY"));

        String otp = captureLastOtp(email);
        MvcResult res = mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", otp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.activeRole").value(role.name()))
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return new LoginTokens(
                json.path("accessToken").asText(),
                res.getResponse().getCookie(RefreshTokenService.REFRESH_COOKIE_NAME),
                json
        );
    }

    private LoginTokens loginWithRole(String email, String password, UserRole role) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password,
                                "role", role.name()
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.activeRole").value(role.name()))
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return new LoginTokens(
                json.path("accessToken").asText(),
                res.getResponse().getCookie(RefreshTokenService.REFRESH_COOKIE_NAME),
                json
        );
    }

    private Product createPublishedProductForEmail(String sellerEmail, String title) {
        User seller = userRepository.findByEmailIgnoreCase(sellerEmail).orElseThrow();
        Artisan artisan = artisanRepository.findByUserId(seller.getId()).orElseThrow();
        return productRepository.save(Product.builder()
                .sku("SKU-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .artisan(artisan)
                .artisanName(artisan.getName())
                .cluster(artisan.getCluster())
                .state(artisan.getState())
                .category(CraftCategory.textile)
                .imageUrl("https://example.com/item.jpg")
                .titleEn(title)
                .titleHi(title)
                .price(new BigDecimal("1500.00"))
                .suggestedPrice(new BigDecimal("1500.00"))
                .priceRangeMin(new BigDecimal("1200.00"))
                .priceRangeMax(new BigDecimal("1800.00"))
                .moq(2)
                .stock(10)
                .inStock(true)
                .published(true)
                .moderated(true)
                .status(ProductStatus.published)
                .build());
    }

    @Test
    void test01_registerSellerVerifyThenAddBuyer_oneUserTwoRolesTwoProfiles() throws Exception {
        String email = uniqueEmail("dual");
        registerAndVerify(email, "Dual Person", "Password123!", UserRole.SELLER);

        reset(emailService);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Ignored Name",
                                "email", email,
                                "password", "DifferentPass999!",
                                "role", "BUYER"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ADD_ROLE_OTP_SENT"))
                .andExpect(jsonPath("$.email").value(email.charAt(0) + "***@kalasetu.test"));

        String addRoleOtp = captureLastOtp(email);
        mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        // Attempt client role tampering: must still assign BUYER from EmailOtp.pendingRole
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "otp", addRoleOtp,
                                "role", "SELLER"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.activeRole").value("BUYER"))
                .andExpect(jsonPath("$.user.availableRoles", hasItem("SELLER")))
                .andExpect(jsonPath("$.user.availableRoles", hasItem("BUYER")));

        User user = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(userRoleRepository.findByUserId(user.getId())).hasSize(2);
        assertThat(artisanRepository.findByUserId(user.getId())).isPresent();
        assertThat(buyerProfileRepository.findByUserId(user.getId())).isPresent();
        assertThat(user.getFullName()).isEqualTo("Dual Person");
    }

    @Test
    void test02_registerSameRoleTwice_returns409() throws Exception {
        String email = uniqueEmail("dup");
        registerAndVerify(email, "Same Role", "Password123!", UserRole.SELLER);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Same Role",
                                "email", email,
                                "password", "Password123!",
                                "role", "SELLER"
                        ))))
                .andExpect(status().isConflict());
    }

    @Test
    void test03_loginAsBuyerBeforeAdding_returns403RoleNotAdded() throws Exception {
        String email = uniqueEmail("onlyseller");
        registerAndVerify(email, "Seller Only", "Password123!", UserRole.SELLER);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Password123!",
                                "role", "BUYER"
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ROLE_NOT_ADDED"));
    }

    @Test
    void test04_and_test05_tokenIsolationAndRefreshPreservesRole() throws Exception {
        String email = uniqueEmail("iso");
        registerAndVerify(email, "Iso User", "Password123!", UserRole.SELLER);

        reset(emailService);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Iso User",
                                "email", email,
                                "password", "Ignored123!",
                                "role", "BUYER"
                        ))))
                .andExpect(status().isOk());
        String addOtp = captureLastOtp(email);
        mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", addOtp))))
                .andExpect(status().isOk());

        LoginTokens sellerSession = loginWithRole(email, "Password123!", UserRole.SELLER);
        LoginTokens buyerSession = loginWithRole(email, "Password123!", UserRole.BUYER);

        // Role isolation on the SAME user
        mockMvc.perform(get("/api/seller/dashboard").header("Authorization", "Bearer " + buyerSession.accessToken()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/buyer/profile").header("Authorization", "Bearer " + sellerSession.accessToken()))
                .andExpect(status().isForbidden());
        // SELLER can inquire/message ANOTHER seller's product as buyer, but gets 403 SELF_DEALING_NOT_ALLOWED on own product
        Product ownItem = createPublishedProductForEmail(email, "Seller Own Item");
        String otherSellerEmail = uniqueEmail("otherseller");
        registerAndVerify(otherSellerEmail, "Other Seller", "Password123!", UserRole.SELLER);
        Product otherItem = createPublishedProductForEmail(otherSellerEmail, "Other Seller Item");

        mockMvc.perform(post("/api/inquiries")
                        .header("Authorization", "Bearer " + sellerSession.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", ownItem.getId(),
                                "quantity", 5,
                                "offeredPricePerUnit", 500,
                                "buyerType", "b2b_retailer",
                                "message", "own item blocked"
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("SELF_DEALING_NOT_ALLOWED"));

        mockMvc.perform(post("/api/inquiries")
                        .header("Authorization", "Bearer " + sellerSession.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", otherItem.getId(),
                                "quantity", 5,
                                "offeredPricePerUnit", 500,
                                "buyerType", "b2b_retailer",
                                "message", "sourcing from another artisan"
                        ))))
                .andExpect(status().isCreated());

        // Refresh keeps BUYER activeRole even if client attempts {"role":"SELLER"}
        MvcResult refreshRes = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(buyerSession.refreshCookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"SELLER\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.activeRole").value("BUYER"))
                .andReturn();
        String refreshedToken = objectMapper.readTree(refreshRes.getResponse().getContentAsString())
                .path("accessToken").asText();
        mockMvc.perform(get("/api/seller/dashboard").header("Authorization", "Bearer " + refreshedToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void test06_07_08_selfDealingGuardsOtherSellerAllowedAndSearchExcluded() throws Exception {
        String dualEmail = uniqueEmail("self");
        registerAndVerify(dualEmail, "Self Artisan", "Password123!", UserRole.SELLER);
        reset(emailService);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Self Artisan",
                                "email", dualEmail,
                                "password", "Password123!",
                                "role", "BUYER"
                        ))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", dualEmail, "otp", captureLastOtp(dualEmail)))))
                .andExpect(status().isOk());

        String otherEmail = uniqueEmail("other");
        registerAndVerify(otherEmail, "Other Artisan", "Password123!", UserRole.SELLER);

        Product ownProduct = createPublishedProductForEmail(dualEmail, "Own Silk Saree");
        Product otherProduct = createPublishedProductForEmail(otherEmail, "Other Silk Saree");
        Artisan ownArtisan = ownProduct.getArtisan();

        LoginTokens buyerSession = loginWithRole(dualEmail, "Password123!", UserRole.BUYER);
        String buyerToken = "Bearer " + buyerSession.accessToken();

        // 06: Own product/artisan blocked with 403 SELF_DEALING_NOT_ALLOWED
        mockMvc.perform(post("/api/inquiries")
                        .header("Authorization", buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", ownProduct.getId(),
                                "quantity", 5,
                                "offeredPricePerUnit", 1200,
                                "buyerType", "b2b_retailer",
                                "message", "Trying to buy own item"
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("SELF_DEALING_NOT_ALLOWED"));

        mockMvc.perform(post("/api/messages")
                        .header("Authorization", buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "artisanId", ownArtisan.getId(),
                                "text", "Hello myself",
                                "language", "en"
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("SELF_DEALING_NOT_ALLOWED"));

        mockMvc.perform(post("/api/buyer/saved/products/" + ownProduct.getId())
                        .header("Authorization", buyerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("SELF_DEALING_NOT_ALLOWED"));

        mockMvc.perform(post("/api/buyer/saved/artisans/" + ownArtisan.getId())
                        .header("Authorization", buyerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("SELF_DEALING_NOT_ALLOWED"));

        // Read-only detail still allowed with isOwnProduct = true
        mockMvc.perform(get("/api/products/" + ownProduct.getId()).header("Authorization", buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.product.isOwnProduct").value(true));

        // 07: Can inquire, message, and save ANOTHER seller's product
        mockMvc.perform(post("/api/inquiries")
                        .header("Authorization", buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", otherProduct.getId(),
                                "quantity", 5,
                                "offeredPricePerUnit", 1300,
                                "buyerType", "b2b_retailer",
                                "message", "Interested in wholesale lot"
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/messages")
                        .header("Authorization", buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "artisanId", otherProduct.getArtisan().getId(),
                                "text", "Hi, what is lead time?",
                                "language", "en"
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/buyer/saved/products/" + otherProduct.getId())
                        .header("Authorization", buyerToken))
                .andExpect(status().isOk());

        // 08: Own product excluded from buyer catalog & buyer AI search
        mockMvc.perform(get("/api/products").header("Authorization", buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.products[*].id", not(hasItem(String.valueOf(ownProduct.getId())))))
                .andExpect(jsonPath("$.products[*].id", hasItem(String.valueOf(otherProduct.getId()))));

        mockMvc.perform(post("/api/ai/buyer-search")
                        .header("Authorization", buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"silk\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.matchedProductIds", not(hasItem(String.valueOf(ownProduct.getId())))))
                .andExpect(jsonPath("$.result.matchedProductIds", hasItem(String.valueOf(otherProduct.getId()))));
    }

    @Test
    void test09_concurrentRegisterSameEmail_neverDuplicatesUserRow() throws Exception {
        String email = uniqueEmail("race");
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<?> f1 = pool.submit(() -> {
                start.await();
                emailOtpService.register(new RegisterRequest("Race One", email, "Password123!", UserRole.SELLER));
                return null;
            });
            Future<?> f2 = pool.submit(() -> {
                start.await();
                emailOtpService.register(new RegisterRequest("Race Two", email, "Password123!", UserRole.SELLER));
                return null;
            });
            start.countDown();
            try { f1.get(); } catch (Exception ignored) {}
            try { f2.get(); } catch (Exception ignored) {}
        } finally {
            pool.shutdownNow();
        }
        long count = userRepository.findAll().stream()
                .filter(u -> email.equalsIgnoreCase(u.getEmail()))
                .count();
        assertThat(count).isEqualTo(1);
    }

    @Test
    void test10_attackerCannotOverwriteVictimPasswordOrAddRoleWithoutOtp() throws Exception {
        String victimEmail = uniqueEmail("victim");
        registerAndVerify(victimEmail, "Victim User", "VictimPass123!", UserRole.SELLER);

        reset(emailService);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Evil Attacker",
                                "email", victimEmail,
                                "password", "EvilPass999!",
                                "role", "BUYER"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ADD_ROLE_OTP_SENT"));

        // Victim password still works
        loginWithRole(victimEmail, "VictimPass123!", UserRole.SELLER);

        // Attacker password rejected
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", victimEmail,
                                "password", "EvilPass999!",
                                "role", "SELLER"
                        ))))
                .andExpect(status().isUnauthorized());

        // BUYER role NOT added without OTP verification
        User victim = userRepository.findByEmailIgnoreCase(victimEmail).orElseThrow();
        assertThat(userRoleRepository.existsByUserIdAndRole(victim.getId(), UserRole.BUYER)).isFalse();
    }

    @Test
    void test11_googleLoginExistingEmailNewRole_addsRoleWithoutDuplicateUser() throws Exception {
        String email = uniqueEmail("google");
        registerAndVerify(email, "Google Link User", "Password123!", UserRole.SELLER);
        User before = userRepository.findByEmailIgnoreCase(email).orElseThrow();

        OAuth2User oauthUser = new DefaultOAuth2User(
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                Map.of(
                        "sub", "g-sub-" + UUID.randomUUID(),
                        "email", email,
                        "email_verified", true,
                        "name", "Google Name",
                        "picture", "https://example.com/pic.png"
                ),
                "sub"
        );

        GoogleAuthService.GoogleAuthResult res = googleAuthService.authenticateGoogleUserWithRole(oauthUser, UserRole.BUYER);
        assertThat(res.user().getId()).isEqualTo(before.getId());
        assertThat(res.activeRole()).isEqualTo(UserRole.BUYER);
        assertThat(userRoleRepository.findByUserId(before.getId())).hasSize(2);
        assertThat(artisanRepository.findByUserId(before.getId())).isPresent();
        assertThat(buyerProfileRepository.findByUserId(before.getId())).isPresent();
    }

    @Test
    void test12_adminRoleBlockedAndNoRoleSwitchEndpoint() throws Exception {
        String email = uniqueEmail("adminblock");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Try Admin",
                                "email", email,
                                "password", "Password123!",
                                "role", "ADMIN"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Password123!",
                                "role", "ADMIN"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "otp", "123456",
                                "role", "ADMIN"
                        ))))
                .andExpect(status().isBadRequest());

        // Direct role-switch endpoint must not exist
        LoginTokens seller = registerAndVerify(uniqueEmail("noswitch"), "No Switch", "Password123!", UserRole.SELLER);
        int switchStatus = mockMvc.perform(post("/api/auth/role")
                        .header("Authorization", "Bearer " + seller.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"BUYER\"}"))
                .andReturn()
                .getResponse()
                .getStatus();
        assertThat(switchStatus).isIn(404, 405, 403, 500); // Spring MVC returns 404/405/500 (NoResourceFoundException) when unmapped
    }
}
