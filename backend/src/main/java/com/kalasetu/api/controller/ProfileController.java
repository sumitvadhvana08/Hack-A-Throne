package com.kalasetu.api.controller;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.NewsletterSubscriber;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.NewsletterSubscriberRepository;
import com.kalasetu.api.repository.ProductRepository;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;
    private final UserRepository userRepository;
    private final BuyerProfileRepository buyerProfileRepository;
    private final ProductRepository productRepository;
    private final ArtisanRepository artisanRepository;
    private final NewsletterSubscriberRepository newsletterRepository;

    @GetMapping("/artisans")
    public ResponseEntity<Map<String, Object>> listArtisans() {
        return ResponseEntity.ok(Map.of("artisans", profileService.getAllArtisans()));
    }

    @PatchMapping("/artisans/{id}")
    public ResponseEntity<Map<String, Object>> updateArtisan(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Object> patch
    ) {
        boolean isAdmin = "ADMIN".equals(principal.getRole());
        return ResponseEntity.ok(Map.of("artisan", profileService.updateArtisan(id, patch, isAdmin)));
    }

    @PatchMapping("/buyer/profile")
    public ResponseEntity<Map<String, Object>> updateBuyerProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> patch
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        BuyerProfile buyer = profileService.ensureBuyerProfile(user);
        return ResponseEntity.ok(Map.of("buyerProfile", profileService.updateBuyerProfile(buyer, patch)));
    }

    @PostMapping("/buyer/saved/products/{id}")
    public ResponseEntity<Map<String, Object>> toggleSavedProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        BuyerProfile buyer = profileService.ensureBuyerProfile(user);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));

        if (buyer.getSavedProducts().contains(product)) {
            buyer.getSavedProducts().remove(product);
        } else {
            buyer.getSavedProducts().add(product);
        }
        buyerProfileRepository.save(buyer);
        return ResponseEntity.ok(Map.of(
                "savedProductIds",
                buyer.getSavedProducts().stream().map(p -> String.valueOf(p.getId())).toList()
        ));
    }

    @PostMapping("/buyer/saved/artisans/{id}")
    public ResponseEntity<Map<String, Object>> toggleSavedArtisan(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        BuyerProfile buyer = profileService.ensureBuyerProfile(user);
        Artisan artisan = artisanRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Artisan not found."));

        if (buyer.getSavedArtisans().contains(artisan)) {
            buyer.getSavedArtisans().remove(artisan);
        } else {
            buyer.getSavedArtisans().add(artisan);
        }
        buyerProfileRepository.save(buyer);
        return ResponseEntity.ok(Map.of(
                "savedArtisanIds",
                buyer.getSavedArtisans().stream().map(a -> String.valueOf(a.getId())).toList()
        ));
    }

    @PostMapping("/newsletter")
    public ResponseEntity<Map<String, Object>> subscribe(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null || !email.trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new BadRequestException("Please enter a valid email address.");
        }
        String normalized = email.trim().toLowerCase();
        if (!newsletterRepository.existsByEmailIgnoreCase(normalized)) {
            newsletterRepository.save(NewsletterSubscriber.builder().email(normalized).build());
        }
        return ResponseEntity.ok(Map.of("subscribed", true, "subscribers", newsletterRepository.count()));
    }
}
