package com.kalasetu.api.repository;

import com.kalasetu.api.entity.ComparableMarketItem;
import com.kalasetu.api.enums.CraftCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComparableMarketItemRepository extends JpaRepository<ComparableMarketItem, Long> {
    List<ComparableMarketItem> findByCategory(CraftCategory category);
}
