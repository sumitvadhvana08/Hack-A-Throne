package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.BuyerInquiry;
import com.kalasetu.api.entity.BuyerProfile;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ProductRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ProductDeletePersistenceTest {

    @Autowired private ProductService productService;
    @Autowired private ProductRepository productRepository;
    @Autowired private ArtisanRepository artisanRepository;
    @Autowired private BuyerProfileRepository buyerProfileRepository;
    @Autowired private BuyerInquiryRepository buyerInquiryRepository;
    @Autowired private EntityManager entityManager;

    @Test
    void hardDeletesProductLinkedInSavedProductsTableWithoutSqlError() {
        Artisan artisan = artisanRepository.saveAndFlush(Artisan.builder()
                .name("Test Artisan")
                .cluster("Kutch")
                .craftFocus(CraftCategory.textile)
                .build());

        Product product = productRepository.saveAndFlush(Product.builder()
                .sku("KS-DEL-" + System.nanoTime())
                .artisan(artisan)
                .artisanName(artisan.getName())
                .cluster(artisan.getCluster())
                .category(CraftCategory.textile)
                .imageUrl("/uploads/test.jpg")
                .titleEn("Test Shawl")
                .titleHi("Test Shawl")
                .suggestedPrice(new BigDecimal("1000.00"))
                .priceRangeMin(new BigDecimal("900.00"))
                .priceRangeMax(new BigDecimal("1100.00"))
                .price(new BigDecimal("1000.00"))
                .build());

        BuyerProfile buyer = buyerProfileRepository.saveAndFlush(BuyerProfile.builder()
                .businessName("Test Buyer Co")
                .contactPerson("Buyer")
                .businessCategory("retail")
                .location("Surat")
                .build());
        buyer.getSavedProducts().add(product);
        buyerProfileRepository.saveAndFlush(buyer);

        // Simulate a fresh HTTP DELETE request (detached BuyerProfile is not in session)
        Long artisanId = artisan.getId();
        Long productId = product.getId();
        entityManager.clear();

        Artisan managedArtisan = artisanRepository.findById(artisanId).orElseThrow();
        productService.deleteProductForArtisan(managedArtisan, productId);
        entityManager.flush();
        entityManager.clear();

        assertThat(productRepository.findById(productId)).isEmpty();
    }

    @Test
    void softDeletesProductWithExistingInquiryAndHidesFromActiveListings() {
        Artisan artisan = artisanRepository.saveAndFlush(Artisan.builder()
                .name("Inquiry Artisan")
                .cluster("Jaipur")
                .craftFocus(CraftCategory.pottery)
                .build());

        Product product = productRepository.saveAndFlush(Product.builder()
                .sku("KS-INQ-" + System.nanoTime())
                .artisan(artisan)
                .artisanName(artisan.getName())
                .cluster(artisan.getCluster())
                .category(CraftCategory.pottery)
                .imageUrl("/uploads/pot.jpg")
                .titleEn("Blue Pot")
                .titleHi("Blue Pot")
                .suggestedPrice(new BigDecimal("800.00"))
                .priceRangeMin(new BigDecimal("700.00"))
                .priceRangeMax(new BigDecimal("900.00"))
                .price(new BigDecimal("800.00"))
                .published(true)
                .moderated(true)
                .build());

        BuyerInquiry inquiry = buyerInquiryRepository.saveAndFlush(BuyerInquiry.builder()
                .product(product)
                .productTitle(product.getTitleEn())
                .artisan(artisan)
                .artisanName(artisan.getName())
                .buyerName("Buyer A")
                .organization("Org A")
                .quantity(5)
                .offeredPricePerUnit(new BigDecimal("750.00"))
                .message("Need 5 units")
                .build());

        Long artisanId = artisan.getId();
        Long productId = product.getId();
        Long inquiryId = inquiry.getId();
        entityManager.clear();

        Artisan managedArtisan = artisanRepository.findById(artisanId).orElseThrow();
        productService.deleteProductForArtisan(managedArtisan, productId);
        entityManager.flush();
        entityManager.clear();

        Product reloaded = productRepository.findById(productId).orElseThrow();
        assertThat(reloaded.getDeletedAt()).isNotNull();
        assertThat(reloaded.isPublished()).isFalse();
        assertThat(productRepository.findByArtisanIdAndDeletedAtIsNullOrderByCreatedAtDesc(artisanId)).isEmpty();
        assertThat(buyerInquiryRepository.findById(inquiryId)).isPresent();
    }
}
