package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.ProductStatus;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductDeleteServiceTest {

    private final ProductRepository productRepo = mock(ProductRepository.class);
    private final ArtisanRepository artisanRepo = mock(ArtisanRepository.class);
    private final BuyerProfileRepository buyerRepo = mock(BuyerProfileRepository.class);
    private final ChatMessageRepository chatRepo = mock(ChatMessageRepository.class);
    private final BuyerInquiryRepository inquiryRepo = mock(BuyerInquiryRepository.class);
    private final MarketplaceOrderRepository orderRepo = mock(MarketplaceOrderRepository.class);
    private final MarketplaceDtoMapper mapper = mock(MarketplaceDtoMapper.class);
    private final RealtimeEventService sse = mock(RealtimeEventService.class);

    private final ProductService service = new ProductService(
            productRepo, artisanRepo, buyerRepo, chatRepo, inquiryRepo, orderRepo, mapper, sse
    );

    @Test
    void hardDeletesProductWithNoInquiriesOrOrdersAfterClearingLinks() {
        Artisan artisan = Artisan.builder().id(10L).name("Sumit").cluster("Kutch").build();
        Product p = Product.builder().id(55L).sku("KS-1").artisan(artisan).artisanName("Sumit")
                .cluster("Kutch").category(CraftCategory.textile).imageUrl("/uploads/a.jpg")
                .titleEn("Shawl").titleHi("Shawl").suggestedPrice(BigDecimal.TEN)
                .priceRangeMin(BigDecimal.ONE).priceRangeMax(BigDecimal.TEN).price(BigDecimal.TEN).build();

        when(productRepo.findByIdAndArtisanIdAndDeletedAtIsNull(55L, 10L)).thenReturn(Optional.of(p));
        when(inquiryRepo.countByProductId(55L)).thenReturn(0L);
        when(orderRepo.countByProductId(55L)).thenReturn(0L);
        when(productRepo.countByArtisanIdAndPublishedTrueAndDeletedAtIsNull(10L)).thenReturn(0L);

        service.deleteProductForArtisan(artisan, 55L);

        verify(buyerRepo).deleteSavedProductLinks(55L);
        verify(chatRepo).detachProduct(55L);
        verify(productRepo).delete(p);
        verify(productRepo, never()).save(any());
        verify(artisanRepo).save(artisan);
        verify(sse).publishAfterCommit(any());
    }

    @Test
    void softDeletesProductWhenInquiriesOrOrdersExistSoHistoryStaysIntact() {
        Artisan artisan = Artisan.builder().id(10L).name("Sumit").cluster("Kutch").build();
        Product p = Product.builder().id(56L).sku("KS-2").artisan(artisan).artisanName("Sumit")
                .cluster("Kutch").category(CraftCategory.textile).imageUrl("/uploads/b.jpg")
                .titleEn("Shawl").titleHi("Shawl").suggestedPrice(BigDecimal.TEN)
                .priceRangeMin(BigDecimal.ONE).priceRangeMax(BigDecimal.TEN).price(BigDecimal.TEN)
                .published(true).moderated(true).status(ProductStatus.published).build();

        when(productRepo.findByIdAndArtisanIdAndDeletedAtIsNull(56L, 10L)).thenReturn(Optional.of(p));
        when(inquiryRepo.countByProductId(56L)).thenReturn(2L);
        when(orderRepo.countByProductId(56L)).thenReturn(0L);
        when(productRepo.countByArtisanIdAndPublishedTrueAndDeletedAtIsNull(10L)).thenReturn(0L);

        service.deleteProductForArtisan(artisan, 56L);

        verify(buyerRepo).deleteSavedProductLinks(56L);
        verify(chatRepo).detachProduct(56L);
        verify(productRepo, never()).delete(p);
        verify(productRepo).save(p);
        assertThat(p.getDeletedAt()).isNotNull();
        assertThat(p.isPublished()).isFalse();
        assertThat(p.isModerated()).isFalse();
        assertThat(p.getStatus()).isEqualTo(ProductStatus.draft);
        verify(sse).publishAfterCommit(any());
    }
}
