package com.kalasetu.api.repository;

import com.kalasetu.api.entity.ArtisanNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ArtisanNotificationRepository extends JpaRepository<ArtisanNotification, Long> {
    List<ArtisanNotification> findByArtisanIdOrderByCreatedAtDesc(Long artisanId);
    List<ArtisanNotification> findAllByOrderByCreatedAtDesc();
}
