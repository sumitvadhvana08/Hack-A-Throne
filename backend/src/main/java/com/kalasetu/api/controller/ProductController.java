package com.kalasetu.api.controller;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.ProductPdfService;
import com.kalasetu.api.service.ProductService;
import com.kalasetu.api.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;
    private final ProductPdfService productPdfService;
    private final ProfileService profileService;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<Map<String, Object>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long artisanId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) java.math.BigDecimal minPrice,
            @RequestParam(required = false) java.math.BigDecimal maxPrice,
            @RequestParam(required = false) Integer maxMoq,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Long excludeOwnerUserId = (principal != null && "BUYER".equals(principal.getRole())) ? principal.getId() : null;
        return ResponseEntity.ok(productService.searchPublicProducts(
                category, artisanId, search, minPrice, maxPrice, maxMoq, sort, page, size, excludeOwnerUserId
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> get(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        Long viewerUserId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(productService.getProductWithArtisan(id, viewerUserId));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Artisan artisan = profileService.ensureArtisanProfile(user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("product", productService.createProduct(artisan, body)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<Map<String, Object>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Object> patch
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Artisan artisan = profileService.ensureArtisanProfile(user);
        return ResponseEntity.ok(Map.of("product", productService.updateProductForArtisan(artisan, id, patch)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Artisan artisan = profileService.ensureArtisanProfile(user);
        productService.deleteProductForArtisan(artisan, id);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @GetMapping("/{id}/gem-export")
    public ResponseEntity<Map<String, Object>> gemExport(@PathVariable Long id) {
        return ResponseEntity.ok(productService.buildGemExport(id));
    }

    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        ProductPdfService.PdfDocument pdf = productPdfService.generateProductPdf(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename(pdf.filename()).build());
        return new ResponseEntity<>(pdf.bytes(), headers, HttpStatus.OK);
    }
}
