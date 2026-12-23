package com.kalasetu.api.repository;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.enums.VerifiedStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ArtisanRepository extends JpaRepository<Artisan, Long> {
    Optional<Artisan> findByUserId(Long userId);
    List<Artisan> findByVerifiedStatus(VerifiedStatus verifiedStatus);
}
