package com.kalasetu.api.controller;

import com.kalasetu.api.dto.SendMessageRequest;
import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.ArtisanNotification;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.ChatMessage;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanNotificationRepository;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.MarketplaceDtoMapper;
import com.kalasetu.api.service.ProfileService;
import com.kalasetu.api.service.RealtimeEventService;
import com.kalasetu.api.service.SelfDealingPolicy;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MessageNotificationController {

    private final ChatMessageRepository messageRepository;
    private final ArtisanNotificationRepository notificationRepository;
    private final ArtisanRepository artisanRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final ProfileService profileService;
    private final MarketplaceDtoMapper mapper;
    private final RealtimeEventService realtimeEventService;
    private final SelfDealingPolicy selfDealingPolicy;

    @GetMapping("/messages/threads")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listThreads(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        BuyerProfile buyer = requireBuyer(principal);
        List<ChatMessage> all = messageRepository.findByBuyerIdOrderByCreatedAtAsc(buyer.getId())
                .stream()
                .filter(m -> !selfDealingPolicy.isSelfChat(m))
                .toList();

        Map<Long, List<ChatMessage>> byArtisan = all.stream()
                .collect(Collectors.groupingBy(m -> m.getArtisan().getId(), LinkedHashMap::new, Collectors.toList()));

        List<Map<String, Object>> threads = new ArrayList<>();
        for (Map.Entry<Long, List<ChatMessage>> entry : byArtisan.entrySet()) {
            List<ChatMessage> msgs = entry.getValue();
            ChatMessage last = msgs.getLast();
            long unread = msgs.stream()
                    .filter(m -> "seller".equalsIgnoreCase(m.getSenderRole()) && !m.isRead())
                    .count();
            Map<String, Object> t = new LinkedHashMap<>();
            t.put("threadId", last.getThreadId());
            t.put("artisanId", String.valueOf(last.getArtisan().getId()));
            t.put("artisanName", last.getArtisanName());
            t.put("unreadCount", unread);
            t.put("lastMessage", mapper.toMessageDto(last));
            threads.add(t);
        }
        return ResponseEntity.ok(Map.of("threads", threads));
    }

    @GetMapping("/messages")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> listMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long artisanId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        BuyerProfile buyer = requireBuyer(principal);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);

        if (artisanId != null) {
            Page<ChatMessage> result = messageRepository.findByBuyerIdAndArtisanIdOrderByCreatedAtAsc(
                    buyer.getId(), artisanId, PageRequest.of(safePage, safeSize)
            );
            return ResponseEntity.ok(Map.of(
                    "messages", result.getContent().stream().filter(m -> !selfDealingPolicy.isSelfChat(m)).map(this::toSafeMessageDto).toList(),
                    "page", result.getNumber(),
                    "size", result.getSize(),
                    "totalElements", result.getTotalElements(),
                    "totalPages", result.getTotalPages()
            ));
        }

        List<ChatMessage> msgs = messageRepository.findByBuyerIdOrderByCreatedAtAsc(buyer.getId())
                .stream()
                .filter(m -> !selfDealingPolicy.isSelfChat(m))
                .toList();
        return ResponseEntity.ok(Map.of("messages", msgs.stream().map(this::toSafeMessageDto).toList()));
    }

    @PostMapping("/messages")
    @Transactional
    public ResponseEntity<Map<String, Object>> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SendMessageRequest body
    ) {
        BuyerProfile buyer = requireBuyer(principal);
        Artisan artisan = artisanRepository.findById(body.artisanId())
                .orElseThrow(() -> new ResourceNotFoundException("Artisan not found."));
        Long buyerUserId = buyer.getUser() != null ? buyer.getUser().getId() : null;
        selfDealingPolicy.assertNotOwnArtisan(buyerUserId, artisan);

        Product product = null;
        if (body.productId() != null) {
            product = productRepository.findById(body.productId()).orElse(null);
            if (product != null) {
                selfDealingPolicy.assertNotOwnProduct(buyerUserId, product);
            }
        }

        LanguageCode lang = LanguageCode.en;
        if (body.language() != null && !body.language().isBlank()) {
            lang = LanguageCode.valueOf(body.language().trim().toLowerCase());
        }

        // Thread ID is ALWAYS derived server-side from buyer + artisan
        String threadId = "thread-b" + buyer.getId() + "-a" + artisan.getId();

        ChatMessage saved = messageRepository.save(ChatMessage.builder()
                .threadId(threadId)
                .artisan(artisan)
                .artisanName(artisan.getName())
                .buyer(buyer)
                .buyerOrg(buyer.getBusinessName())
                .product(product)
                .productTitle(product != null ? product.getTitleEn() : null)
                .senderRole("buyer")
                .senderName(buyer.getContactPerson())
                .text(body.text().trim())
                .language(lang)
                .read(false)
                .build());

        Map<String, Object> dto = toSafeMessageDto(saved);
        Long sellerUserId = artisan.getUser() != null ? artisan.getUser().getId() : null;
        realtimeEventService.publishAfterCommit(() -> {
            realtimeEventService.sendToUser(buyerUserId, "message", dto);
            if (sellerUserId != null && !sellerUserId.equals(buyerUserId)) {
                realtimeEventService.sendToUser(sellerUserId, "message", dto);
            }
        });

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", dto));
    }

    @PostMapping("/messages/read")
    @Transactional
    public ResponseEntity<Map<String, Object>> markThreadRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Long> body
    ) {
        BuyerProfile buyer = requireBuyer(principal);
        Long artisanId = body.get("artisanId");
        if (artisanId == null) {
            throw new ResourceNotFoundException("artisanId is required.");
        }
        int updated = messageRepository.markThreadReadForBuyer(buyer.getId(), artisanId);
        if (updated > 0) {
            Long buyerUserId = buyer.getUser() != null ? buyer.getUser().getId() : null;
            Long sellerUserId = artisanRepository.findById(artisanId)
                    .map(a -> a.getUser() != null ? a.getUser().getId() : null)
                    .orElse(null);
            Map<String, Object> evt = Map.of(
                    "buyerId", String.valueOf(buyer.getId()),
                    "artisanId", String.valueOf(artisanId),
                    "readerRole", "buyer"
            );
            realtimeEventService.publishAfterCommit(() -> {
                realtimeEventService.sendToUser(buyerUserId, "messages_read", evt);
                if (sellerUserId != null && !sellerUserId.equals(buyerUserId)) {
                    realtimeEventService.sendToUser(sellerUserId, "messages_read", evt);
                }
            });
        }
        return ResponseEntity.ok(Map.of("markedRead", updated));
    }

    @PostMapping("/notifications/{id}/read")
    public ResponseEntity<Map<String, Object>> markRead(@PathVariable Long id) {
        ArtisanNotification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        n.setRead(true);
        return ResponseEntity.ok(Map.of("notification", mapper.toNotificationDto(notificationRepository.save(n))));
    }

    private Map<String, Object> toSafeMessageDto(ChatMessage m) {
        return mapper.toMessageDto(m);
    }

    private BuyerProfile requireBuyer(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return profileService.ensureBuyerProfile(user);
    }
}
