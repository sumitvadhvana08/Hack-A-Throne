package com.kalasetu.api.repository;

import com.kalasetu.api.entity.ChatMessage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findAllByOrderByCreatedAtAsc();
    List<ChatMessage> findByArtisanIdOrderByCreatedAtAsc(Long artisanId);
    List<ChatMessage> findByBuyerIdOrderByCreatedAtAsc(Long buyerId);
    Page<ChatMessage> findByBuyerIdAndArtisanIdOrderByCreatedAtAsc(Long buyerId, Long artisanId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ChatMessage m SET m.read = true WHERE m.buyer.id = :buyerId AND m.artisan.id = :artisanId AND m.senderRole = 'seller' AND m.read = false")
    int markThreadReadForBuyer(@Param("buyerId") Long buyerId, @Param("artisanId") Long artisanId);

    Page<ChatMessage> findByArtisanIdAndBuyerIdOrderByCreatedAtAsc(Long artisanId, Long buyerId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ChatMessage m SET m.read = true WHERE m.artisan.id = :artisanId AND m.buyer.id = :buyerId AND m.senderRole = 'buyer' AND m.read = false")
    int markThreadReadForSeller(@Param("artisanId") Long artisanId, @Param("buyerId") Long buyerId);

    long countByArtisanIdAndSenderRoleAndReadFalse(Long artisanId, String senderRole);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE ChatMessage m SET m.product = null WHERE m.product.id = :productId")
    int detachProduct(@Param("productId") Long productId);
}
