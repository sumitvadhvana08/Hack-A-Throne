package com.kalasetu.api.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * In-memory Server-Sent Events (SSE) broadcaster for real-time updates:
 * - Public catalog events (product_created, product_updated, product_deleted) go to all subscribers.
 * - Private events (message, messages_read, inquiry_updated, order_updated, notification)
 *   go strictly to the authenticated user IDs involved.
 */
@Slf4j
@Service
public class RealtimeEventService {

    private static final long EMITTER_TIMEOUT_MS = 5 * 60 * 1000L;

    private final CopyOnWriteArrayList<SseEmitter> publicEmitters = new CopyOnWriteArrayList<>();
    private final ConcurrentHashMap<Long, CopyOnWriteArrayList<SseEmitter>> userEmitters = new ConcurrentHashMap<>();

    public SseEmitter subscribePublic() {
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        publicEmitters.add(emitter);
        Runnable cleanup = () -> publicEmitters.remove(emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());
        sendSafe(emitter, "connected", Map.of("scope", "public"), cleanup);
        return emitter;
    }

    public SseEmitter subscribeUser(Long userId) {
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        userEmitters.computeIfAbsent(userId, ignored -> new CopyOnWriteArrayList<>()).add(emitter);
        Runnable cleanup = () -> removeUserEmitter(userId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());
        sendSafe(emitter, "connected", Map.of("scope", "user", "userId", userId), cleanup);
        return emitter;
    }

    /**
     * Runs the broadcast only after the current DB transaction commits so clients
     * never receive phantom events for rolled-back writes.
     */
    public void publishAfterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }

    public void broadcastProductEvent(String eventName, Map<String, Object> productDto) {
        if (productDto == null) return;
        for (SseEmitter emitter : publicEmitters) {
            sendSafe(emitter, eventName, productDto, () -> publicEmitters.remove(emitter));
        }
        for (Map.Entry<Long, CopyOnWriteArrayList<SseEmitter>> entry : userEmitters.entrySet()) {
            Long uid = entry.getKey();
            for (SseEmitter emitter : entry.getValue()) {
                sendSafe(emitter, eventName, productDto, () -> removeUserEmitter(uid, emitter));
            }
        }
    }

    public void broadcastProductDeleted(Long productId) {
        Map<String, Object> payload = Map.of("id", String.valueOf(productId));
        for (SseEmitter emitter : publicEmitters) {
            sendSafe(emitter, "product_deleted", payload, () -> publicEmitters.remove(emitter));
        }
        for (Map.Entry<Long, CopyOnWriteArrayList<SseEmitter>> entry : userEmitters.entrySet()) {
            Long uid = entry.getKey();
            for (SseEmitter emitter : entry.getValue()) {
                sendSafe(emitter, "product_deleted", payload, () -> removeUserEmitter(uid, emitter));
            }
        }
    }

    public void sendToUser(Long userId, String eventName, Object payload) {
        if (userId == null || payload == null) return;
        List<SseEmitter> list = userEmitters.get(userId);
        if (list == null || list.isEmpty()) return;
        for (SseEmitter emitter : list) {
            sendSafe(emitter, eventName, payload, () -> removeUserEmitter(userId, emitter));
        }
    }

    @Scheduled(fixedRate = 25_000L)
    public void heartbeat() {
        for (SseEmitter emitter : publicEmitters) {
            sendPing(emitter, () -> publicEmitters.remove(emitter));
        }
        for (Map.Entry<Long, CopyOnWriteArrayList<SseEmitter>> entry : userEmitters.entrySet()) {
            Long uid = entry.getKey();
            for (SseEmitter emitter : entry.getValue()) {
                sendPing(emitter, () -> removeUserEmitter(uid, emitter));
            }
        }
    }

    private void removeUserEmitter(Long userId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> list = userEmitters.get(userId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                userEmitters.remove(userId, list);
            }
        }
    }

    private void sendSafe(SseEmitter emitter, String eventName, Object data, Runnable onFailure) {
        try {
            emitter.send(SseEmitter.event().name(eventName).data(data));
        } catch (IOException | IllegalStateException ex) {
            onFailure.run();
        }
    }

    private void sendPing(SseEmitter emitter, Runnable onFailure) {
        try {
            emitter.send(SseEmitter.event().comment("ping"));
        } catch (IOException | IllegalStateException ex) {
            onFailure.run();
        }
    }
}
