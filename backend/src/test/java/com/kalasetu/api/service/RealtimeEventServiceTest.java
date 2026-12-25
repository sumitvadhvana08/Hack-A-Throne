package com.kalasetu.api.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class RealtimeEventServiceTest {

    @Test
    void publishesImmediatelyWhenNoActiveTransaction() {
        RealtimeEventService service = new RealtimeEventService();
        AtomicBoolean ran = new AtomicBoolean(false);
        service.publishAfterCommit(() -> ran.set(true));
        assertThat(ran).isTrue();
    }

    @Test
    void subscribeBroadcastAndCleanupDoNotThrow() {
        RealtimeEventService service = new RealtimeEventService();
        SseEmitter pub = service.subscribePublic();
        SseEmitter user = service.subscribeUser(42L);
        assertThat(pub).isNotNull();
        assertThat(user).isNotNull();

        assertThatCode(() -> {
            service.broadcastProductEvent("product_created", Map.of("id", "1", "titleEn", "Brass Lamp"));
            service.sendToUser(42L, "message", Map.of("id", "9", "text", "Hello"));
            service.sendToUser(999L, "message", Map.of("id", "10", "text", "No subscriber"));
            service.broadcastProductDeleted(1L);
            service.heartbeat();
        }).doesNotThrowAnyException();

        pub.complete();
        user.complete();
    }
}
