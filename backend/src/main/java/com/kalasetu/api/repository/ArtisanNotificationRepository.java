package com.kalasetu.api.repository;

import com.kalasetu.api.entity.ArtisanNotification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ArtisanNotificationRepository extends JpaRepository<ArtisanNotification, Long> {
    List<ArtisanNotification> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    Page<ArtisanNotification> findByArtisanIdOrderByCreatedAtDesc(Long artisanId, Pageable pageable);
    Optional<ArtisanNotification> findByIdAndArtisanId(Long id, Long artisanId);
    List<ArtisanNotification> findAllByOrderByCreatedAtDesc();
    long countByArtisanIdAndReadFalse(Long artisanId);
}
