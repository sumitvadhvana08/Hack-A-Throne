package com.kalasetu.api.repository;

import com.kalasetu.api.entity.BuyerInquiry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BuyerInquiryRepository extends JpaRepository<BuyerInquiry, Long> {
    List<BuyerInquiry> findAllByOrderByCreatedAtDesc();
    List<BuyerInquiry> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    Page<BuyerInquiry> findByArtisanIdOrderByCreatedAtDesc(Long artisanId, Pageable pageable);
    Page<BuyerInquiry> findByArtisanIdAndStatusOrderByCreatedAtDesc(Long artisanId, String status, Pageable pageable);
    Optional<BuyerInquiry> findByIdAndArtisanId(Long id, Long artisanId);
    long countByArtisanIdAndStatus(Long artisanId, String status);
    long countByProductId(Long productId);
    List<BuyerInquiry> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
}
