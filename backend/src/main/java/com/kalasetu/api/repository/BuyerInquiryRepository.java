package com.kalasetu.api.repository;

import com.kalasetu.api.entity.BuyerInquiry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BuyerInquiryRepository extends JpaRepository<BuyerInquiry, Long> {
    List<BuyerInquiry> findAllByOrderByCreatedAtDesc();
    List<BuyerInquiry> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    List<BuyerInquiry> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
}
