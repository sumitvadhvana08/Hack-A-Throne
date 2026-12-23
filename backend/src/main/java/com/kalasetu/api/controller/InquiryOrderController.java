package com.kalasetu.api.controller;

import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.InquiryOrderService;
import com.kalasetu.api.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class InquiryOrderController {

    private final InquiryOrderService inquiryOrderService;
    private final ProfileService profileService;
    private final UserRepository userRepository;

    @GetMapping("/inquiries")
    public ResponseEntity<Map<String, Object>> listInquiries(@RequestParam(required = false) Long artisanId) {
        return ResponseEntity.ok(Map.of("inquiries", inquiryOrderService.listInquiries(artisanId)));
    }

    @PostMapping("/inquiries")
    public ResponseEntity<Map<String, Object>> createInquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        BuyerProfile buyer = profileService.ensureBuyerProfile(user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("inquiry", inquiryOrderService.createInquiry(buyer, body)));
    }

    @PostMapping("/inquiries/{id}/respond")
    public ResponseEntity<Map<String, Object>> respondInquiry(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        return ResponseEntity.ok(inquiryOrderService.respondInquiry(id, body));
    }

    @GetMapping("/orders")
    public ResponseEntity<Map<String, Object>> listOrders() {
        return ResponseEntity.ok(Map.of("orders", inquiryOrderService.listOrders()));
    }

    @PatchMapping("/orders/{id}")
    public ResponseEntity<Map<String, Object>> updateOrder(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(Map.of("order", inquiryOrderService.updateOrderStatus(id, body.get("status"))));
    }
}
