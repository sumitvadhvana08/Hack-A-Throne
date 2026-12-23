package com.kalasetu.api.repository;

import com.kalasetu.api.entity.MarketplaceOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MarketplaceOrderRepository extends JpaRepository<MarketplaceOrder, Long> {
    List<MarketplaceOrder> findAllByOrderByCreatedAtDesc();
    List<MarketplaceOrder> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    List<MarketplaceOrder> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    Optional<MarketplaceOrder> findByInquiryId(Long inquiryId);
}
