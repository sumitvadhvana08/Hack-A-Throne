package com.kalasetu.api.controller;

import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.RealtimeEventService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Server-Sent Events endpoints for zero-refresh live updates.
 * - /api/events/public: public catalog updates (guests).
 * - /api/events/stream: authenticated user stream (messages, RFQs, orders, notifications + catalog updates).
 */
@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class RealtimeEventController {

    private final RealtimeEventService realtimeEventService;

    @GetMapping(path = "/public", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribePublic(HttpServletResponse response) {
        disableBuffering(response);
        return realtimeEventService.subscribePublic();
    }

    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribeUser(
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletResponse response
    ) {
        disableBuffering(response);
        return realtimeEventService.subscribeUser(principal.getId());
    }

    private void disableBuffering(HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-cache");
        response.setHeader("X-Accel-Buffering", "no");
    }
}
