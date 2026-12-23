package com.kalasetu.api.repository;

import com.kalasetu.api.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findAllByOrderByCreatedAtAsc();
    List<ChatMessage> findByArtisanIdOrderByCreatedAtAsc(Long artisanId);
    List<ChatMessage> findByBuyerIdOrderByCreatedAtAsc(Long buyerId);
}
