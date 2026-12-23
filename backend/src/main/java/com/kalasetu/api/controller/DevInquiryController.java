package com.kalasetu.api.controller;

import com.kalasetu.api.dto.RespondInquiryRequest;
import com.kalasetu.api.service.InquiryOrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * DEV-ONLY helper endpoint to simulate a seller countering a buyer RFQ
 * without running the seller application. Never loaded in production.
 */
@RestController
@Profile("dev")
@RequestMapping("/api/dev/inquiries")
@RequiredArgsConstructor
public class DevInquiryController {

    private final InquiryOrderService inquiryOrderService;

    @PostMapping("/{id}/seller-counter")
    public ResponseEntity<Map<String, Object>> sellerCounter(
            @PathVariable Long id,
            @Valid @RequestBody RespondInquiryRequest request
    ) {
        return ResponseEntity.ok(inquiryOrderService.sellerRespond(id, request));
    }
}
