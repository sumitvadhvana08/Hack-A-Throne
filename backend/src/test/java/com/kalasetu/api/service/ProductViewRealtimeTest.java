package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.repository.ArtisanRepository;
import com.kalasetu.api.repository.BuyerInquiryRepository;
import com.kalasetu.api.repository.BuyerProfileRepository;
import com.kalasetu.api.repository.ChatMessageRepository;
import com.kalasetu.api.repository.MarketplaceOrderRepository;
import com.kalasetu.api.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductViewRealtimeTest {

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
    void incrementsViewsAndBroadcastsRealtimeEventWhenViewedByAnotherAccount() {
        User owner = User.builder().id(10L).email("seller@kalasetu.in").build();
        Artisan artisan = Artisan.builder().id(100L).user(owner).name("Sumit").cluster("Kutch").build();
        Product before = Product.builder().id(55L).sku("KS-1").artisan(artisan).artisanName("Sumit")
                .cluster("Kutch").category(CraftCategory.textile).imageUrl("/u/a.jpg")
                .titleEn("Shawl").titleHi("Shawl").suggestedPrice(BigDecimal.TEN)
                .priceRangeMin(BigDecimal.ONE).priceRangeMax(BigDecimal.TEN).price(BigDecimal.TEN)
                .views(0).build();
        Product after = Product.builder().id(55L).sku("KS-1").artisan(artisan).artisanName("Sumit")
                .cluster("Kutch").category(CraftCategory.textile).imageUrl("/u/a.jpg")
                .titleEn("Shawl").titleHi("Shawl").suggestedPrice(BigDecimal.TEN)
                .priceRangeMin(BigDecimal.ONE).priceRangeMax(BigDecimal.TEN).price(BigDecimal.TEN)
                .views(1).build();

        when(productRepo.findById(55L)).thenReturn(Optional.of(before), Optional.of(after));
        when(mapper.toProductDto(after, 20L)).thenReturn(Map.of("id", "55", "views", 1));
        when(mapper.toProductDto(after, 10L)).thenReturn(Map.of("id", "55", "views", 1, "isOwnProduct", true));
        when(mapper.toArtisanDto(artisan)).thenReturn(Map.of("id", "100"));

        Map<String, Object> result = service.getProductWithArtisan(55L, 20L);

        verify(productRepo).incrementViews(55L);
        assertThat(result.get("product")).isEqualTo(Map.of("id", "55", "views", 1));

        ArgumentCaptor<Runnable> cap = ArgumentCaptor.forClass(Runnable.class);
        verify(sse).publishAfterCommit(cap.capture());
        cap.getValue().run();
        verify(sse).sendToUser(eq(10L), eq("product_updated"), eq(Map.of("id", "55", "views", 1, "isOwnProduct", true)));
    }

    @Test
    void doesNotIncrementViewsWhenViewedByProductOwner() {
        User owner = User.builder().id(10L).email("seller@kalasetu.in").build();
        Artisan artisan = Artisan.builder().id(100L).user(owner).name("Sumit").cluster("Kutch").build();
        Product p = Product.builder().id(55L).sku("KS-1").artisan(artisan).artisanName("Sumit")
                .cluster("Kutch").category(CraftCategory.textile).imageUrl("/u/a.jpg")
                .titleEn("Shawl").titleHi("Shawl").suggestedPrice(BigDecimal.TEN)
                .priceRangeMin(BigDecimal.ONE).priceRangeMax(BigDecimal.TEN).price(BigDecimal.TEN)
                .views(3).build();

        when(productRepo.findById(55L)).thenReturn(Optional.of(p));
        when(mapper.toProductDto(p, 10L)).thenReturn(Map.of("id", "55", "views", 3));
        when(mapper.toArtisanDto(artisan)).thenReturn(Map.of("id", "100"));

        service.getProductWithArtisan(55L, 10L);

        verify(productRepo, never()).incrementViews(any());
        verify(sse, never()).publishAfterCommit(any());
    }
}
