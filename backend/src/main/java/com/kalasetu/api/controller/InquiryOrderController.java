package com.kalasetu.api.controller;

import com.kalasetu.api.dto.CreateInquiryRequest;
import com.kalasetu.api.dto.RespondInquiryRequest;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.InquiryOrderService;
import com.kalasetu.api.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class InquiryOrderController {

    private final InquiryOrderService inquiryOrderService;
    private final ProfileService profileService;
    private final UserRepository userRepository;

    @GetMapping("/inquiries")
    public ResponseEntity<Map<String, Object>> listInquiries(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String scope
    ) {
        if ("SELLER".equals(principal.getRole()) && !"sent".equalsIgnoreCase(scope)) {
            Artisan artisan = requireArtisan(principal);
            List<Map<String, Object>> list = inquiryOrderService.listInquiries(artisan.getId());
            if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)) {
                String normalized = status.trim().toLowerCase();
                list = list.stream().filter(m -> normalized.equals(String.valueOf(m.get("status")))).toList();
            }
            return ResponseEntity.ok(Map.of("inquiries", list));
        }
        BuyerProfile buyer = requireBuyer(principal);
        return ResponseEntity.ok(Map.of("inquiries", inquiryOrderService.listBuyerInquiries(buyer, status)));
    }

    @GetMapping("/inquiries/{id}")
    public ResponseEntity<Map<String, Object>> getInquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        if ("SELLER".equals(principal.getRole())) {
            Artisan artisan = requireArtisan(principal);
            return ResponseEntity.ok(Map.of("inquiry", inquiryOrderService.getArtisanInquiry(artisan, id)));
        }
        BuyerProfile buyer = requireBuyer(principal);
        return ResponseEntity.ok(Map.of("inquiry", inquiryOrderService.getBuyerInquiry(buyer, id)));
    }

    @PostMapping("/inquiries")
    public ResponseEntity<Map<String, Object>> createInquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateInquiryRequest body
    ) {
        BuyerProfile buyer = requireBuyer(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("inquiry", inquiryOrderService.createInquiry(buyer, body)));
    }

    @PostMapping("/inquiries/{id}/respond")
    public ResponseEntity<Map<String, Object>> respondInquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody RespondInquiryRequest body
    ) {
        if ("SELLER".equals(principal.getRole())) {
            Artisan artisan = requireArtisan(principal);
            BuyerProfile buyer = requireBuyer(principal);
            return ResponseEntity.ok(inquiryOrderService.respondByOwner(artisan, buyer, id, body));
        }
        BuyerProfile buyer = requireBuyer(principal);
        return ResponseEntity.ok(inquiryOrderService.buyerRespond(buyer, id, body));
    }

    @GetMapping("/orders")
    public ResponseEntity<Map<String, Object>> listOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String scope
    ) {
        if ("SELLER".equals(principal.getRole()) && !"sent".equalsIgnoreCase(scope)) {
            Artisan artisan = requireArtisan(principal);
            return ResponseEntity.ok(Map.of("orders", inquiryOrderService.listArtisanOrders(artisan.getId())));
        }
        BuyerProfile buyer = requireBuyer(principal);
        return ResponseEntity.ok(Map.of("orders", inquiryOrderService.listBuyerOrders(buyer)));
    }

    @GetMapping("/orders/{id}")
    public ResponseEntity<Map<String, Object>> getOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        if ("SELLER".equals(principal.getRole())) {
            Artisan artisan = requireArtisan(principal);
            return ResponseEntity.ok(Map.of("order", inquiryOrderService.getArtisanOrder(artisan, id)));
        }
        BuyerProfile buyer = requireBuyer(principal);
        return ResponseEntity.ok(Map.of("order", inquiryOrderService.getBuyerOrder(buyer, id)));
    }

    private BuyerProfile requireBuyer(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return profileService.ensureBuyerProfile(user);
    }

    private Artisan requireArtisan(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return profileService.ensureArtisanProfile(user);
    }
}
