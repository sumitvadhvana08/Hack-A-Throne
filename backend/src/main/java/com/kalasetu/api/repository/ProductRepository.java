package com.kalasetu.api.repository;

import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    List<Product> findByPublishedTrueOrderByCreatedAtDesc();
    List<Product> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    Page<Product> findByArtisanIdOrderByCreatedAtDesc(Long artisanId, Pageable pageable);
    Optional<Product> findByIdAndArtisanId(Long id, Long artisanId);
    List<Product> findByCategoryAndPublishedTrueOrderByCreatedAtDesc(CraftCategory category);
    List<Product> findByCategoryOrderByCreatedAtDesc(CraftCategory category);
    List<Product> findAllByOrderByCreatedAtDesc();
    long countByPublishedTrue();
    long countByArtisanId(Long artisanId);
    long countByArtisanIdAndPublishedTrue(Long artisanId);
    long countByCategoryAndPublishedTrueAndModeratedTrue(CraftCategory category);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Product p SET p.views = p.views + 1 WHERE p.id = :id")
    int incrementViews(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Product p SET p.inquiriesCount = p.inquiriesCount + 1 WHERE p.id = :id")
    int incrementInquiriesCount(@Param("id") Long id);
}
