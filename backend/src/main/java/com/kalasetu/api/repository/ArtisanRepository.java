package com.kalasetu.api.repository;

import com.kalasetu.api.entity.Artisan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ArtisanRepository extends JpaRepository<Artisan, Long> {
    Optional<Artisan> findByUserId(Long userId);
}
