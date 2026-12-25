package com.kalasetu.api.repository;

import com.kalasetu.api.entity.BuyerProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BuyerProfileRepository extends JpaRepository<BuyerProfile, Long> {
    Optional<BuyerProfile> findByUserId(Long userId);

    @Modifying(flushAutomatically = true)
    @Query(value = "DELETE FROM saved_products WHERE product_id = :productId", nativeQuery = true)
    int deleteSavedProductLinks(@Param("productId") Long productId);
}
