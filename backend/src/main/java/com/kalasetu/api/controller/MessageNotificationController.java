package com.kalasetu.api.controller;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.ArtisanNotification;
import com.kalasetu.api.entity.ChatMessage;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
public class MessageNotificationController {

    private final ChatMessageRepository messageRepository;
    private final ArtisanNotificationRepository notificationRepository;
    private final ArtisanRepository artisanRepository;
    private final ProductRepository productRepository;
    private final MarketplaceDtoMapper mapper;

    @GetMapping("/messages")
    public ResponseEntity<Map<String, Object>> listMessages(@RequestParam(required = false) Long artisanId) {
        List<ChatMessage> msgs = artisanId != null
                ? messageRepository.findByArtisanIdOrderByCreatedAtAsc(artisanId)
                : messageRepository.findAllByOrderByCreatedAtAsc();
        return ResponseEntity.ok(Map.of("messages", msgs.stream().map(mapper::toMessageDto).toList()));
    }

    @PostMapping("/messages")
    public ResponseEntity<Map<String, Object>> sendMessage(@RequestBody Map<String, Object> body) {
        Object artIdRaw = body.get("artisanId");
        String text = body.get("text") instanceof String s ? s.trim() : "";
        if (artIdRaw == null || text.isEmpty()) {
            throw new BadRequestException("artisanId and message text are required.");
        }

        Long artisanId = Long.valueOf(String.valueOf(artIdRaw));
        Artisan artisan = artisanRepository.findById(artisanId)
                .orElseThrow(() -> new ResourceNotFoundException("Artisan not found."));

        Product product = null;
        if (body.get("productId") != null && !String.valueOf(body.get("productId")).isBlank()) {
            product = productRepository.findById(Long.valueOf(String.valueOf(body.get("productId")))).orElse(null);
        }

        LanguageCode lang = LanguageCode.en;
        if (body.get("language") instanceof String s) {
            try { lang = LanguageCode.valueOf(s.trim().toLowerCase()); } catch (Exception ignored) {}
        }

        ChatMessage saved = messageRepository.save(ChatMessage.builder()
                .threadId("thread-" + artisan.getId())
                .artisan(artisan)
                .artisanName(artisan.getName())
                .buyerOrg(String.valueOf(body.getOrDefault("buyerOrg", "B2B Buyer")))
                .product(product)
                .productTitle(product != null ? product.getTitleEn() : null)
                .senderRole(String.valueOf(body.getOrDefault("senderRole", "buyer")))
                .senderName(String.valueOf(body.getOrDefault("senderName", "User")))
                .text(text)
                .language(lang)
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", mapper.toMessageDto(saved)));
    }

    @PostMapping("/notifications/{id}/read")
    public ResponseEntity<Map<String, Object>> markRead(@PathVariable Long id) {
        ArtisanNotification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        n.setRead(true);
        return ResponseEntity.ok(Map.of("notification", mapper.toNotificationDto(notificationRepository.save(n))));
    }
}
