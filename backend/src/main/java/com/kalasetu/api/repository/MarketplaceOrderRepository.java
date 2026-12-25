package com.kalasetu.api.repository;

import com.kalasetu.api.entity.MarketplaceOrder;
import com.kalasetu.api.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MarketplaceOrderRepository extends JpaRepository<MarketplaceOrder, Long> {
    List<MarketplaceOrder> findAllByOrderByCreatedAtDesc();
    List<MarketplaceOrder> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    Page<MarketplaceOrder> findByArtisanIdOrderByCreatedAtDesc(Long artisanId, Pageable pageable);
    Page<MarketplaceOrder> findByArtisanIdAndStatusOrderByCreatedAtDesc(Long artisanId, OrderStatus status, Pageable pageable);
    Optional<MarketplaceOrder> findByIdAndArtisanId(Long id, Long artisanId);
    long countByArtisanIdAndStatus(Long artisanId, OrderStatus status);
    long countByProductId(Long productId);
    List<MarketplaceOrder> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    Optional<MarketplaceOrder> findByInquiryId(Long inquiryId);
}
