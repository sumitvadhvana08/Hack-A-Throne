package com.kalasetu.api.repository;

import com.kalasetu.api.entity.EmailOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {

    Optional<EmailOtp> findTopByEmailIgnoreCaseOrderByCreatedAtDesc(String email);

    Optional<EmailOtp> findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(String email);

    long countByEmailIgnoreCaseAndCreatedAtAfter(String email, Instant after);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE EmailOtp o SET o.used = true WHERE LOWER(o.email) = LOWER(:email) AND o.used = false")
    int invalidateActiveOtpsForEmail(@Param("email") String email);
}
