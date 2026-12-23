package com.kalasetu.api.repository;

import com.kalasetu.api.entity.Product;
import com.kalasetu.api.enums.CraftCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByPublishedTrueOrderByCreatedAtDesc();
    List<Product> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    List<Product> findByCategoryAndPublishedTrueOrderByCreatedAtDesc(CraftCategory category);
    List<Product> findByCategoryOrderByCreatedAtDesc(CraftCategory category);
    List<Product> findAllByOrderByCreatedAtDesc();
    long countByPublishedTrue();
    long countByArtisanIdAndPublishedTrue(Long artisanId);
}
