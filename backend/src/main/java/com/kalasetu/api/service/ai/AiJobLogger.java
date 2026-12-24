package com.kalasetu.api.service.ai;

import com.kalasetu.api.entity.AIJob;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.repository.AIJobRepository;
import com.kalasetu.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Audit logger for AI jobs stored in the existing ai_jobs table.
 * Never stores prompts, images, transcripts, or secrets.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiJobLogger {

    private final AIJobRepository aiJobRepository;
    private final UserRepository userRepository;

    public String logSuccess(Long userId, String type, long durationMs) {
        return save(userId, type, "completed", "durationMs=" + durationMs);
    }

    public String logFallback(Long userId, String type, long durationMs, String errorCode) {
        return save(userId, type, "completed", "fallback code=" + sanitize(errorCode) + " durationMs=" + durationMs);
    }

    public String logFailure(Long userId, String type, long durationMs, String errorCode) {
        return save(userId, type, "failed", "code=" + sanitize(errorCode) + " durationMs=" + durationMs);
    }

    private String save(Long userId, String type, String status, String summary) {
        String id = "job-" + UUID.randomUUID().toString().substring(0, 8);
        try {
            User user = userId != null ? userRepository.findById(userId).orElse(null) : null;
            aiJobRepository.save(AIJob.builder()
                    .id(id)
                    .user(user)
                    .type(type)
                    .status(status)
                    .errorMessage(summary)
                    .build());
        } catch (Exception ex) {
            log.warn("Could not persist AIJob audit record type={} status={}", type, status);
        }
        return id;
    }

    private String sanitize(String code) {
        if (code == null || code.isBlank()) return "unknown";
        String cleaned = code.replaceAll("[^A-Za-z0-9_\\-]", "_");
        return cleaned.length() > 64 ? cleaned.substring(0, 64) : cleaned;
    }
}
