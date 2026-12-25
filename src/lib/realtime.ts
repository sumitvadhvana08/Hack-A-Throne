import { authApi, getAccessToken } from "./authApi.ts";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export interface RealtimeEvent {
  event: string;
  data: unknown;
}

export interface SubscribeRealtimeOptions {
  authenticated: boolean;
  onEvent: (evt: RealtimeEvent) => void;
  onReconnect?: () => void;
  onStatusChange?: (connected: boolean) => void;
}

/**
 * Lightweight Server-Sent Events (SSE) client built on fetch() + ReadableStream
 * so we can send Authorization: Bearer <token> safely (never exposing JWT in URLs).
 * Automatically reconnects with exponential backoff on network/server interruptions.
 */
export function subscribeRealtimeEvents({
  authenticated,
  onEvent,
  onReconnect,
  onStatusChange,
}: SubscribeRealtimeOptions): () => void {
  let stopped = false;
  let retryDelayMs = 1000;
  let hasConnectedOnce = false;
  let activeController: AbortController | null = null;
  let timer: number | null = null;

  const scheduleReconnect = () => {
    if (stopped) return;
    onStatusChange?.(false);
    const delay = retryDelayMs;
    retryDelayMs = Math.min(10_000, retryDelayMs * 2);
    timer = window.setTimeout(() => {
      void connect();
    }, delay);
  };

  const connect = async (retriedAuth = false) => {
    if (stopped) return;
    const token = authenticated ? getAccessToken() : null;
    const path = authenticated && token ? "/api/events/stream" : "/api/events/public";
    const headers: Record<string, string> = {
      Accept: "text/event-stream",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    activeController = controller;

    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method: "GET",
        headers,
        signal: controller.signal,
      });

      if (res.status === 401 && authenticated && token && !retriedAuth) {
        const refreshed = await authApi.tryRefreshToken();
        if (refreshed && !stopped) {
          void connect(true);
          return;
        }
      }

      if (!res.ok || !res.body) {
        scheduleReconnect();
        return;
      }

      retryDelayMs = 1000;
      onStatusChange?.(true);
      if (hasConnectedOnce) {
        onReconnect?.();
      }
      hasConnectedOnce = true;

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (!stopped) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Split on SSE frame boundary (\n\n or \r\n\r\n)
        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() || "";

        for (const frame of parts) {
          if (!frame.trim()) continue;
          let eventName = "message";
          const dataLines: string[] = [];

          for (const rawLine of frame.split(/\r?\n/)) {
            if (rawLine.startsWith(":")) continue; // heartbeat comment
            if (rawLine.startsWith("event:")) {
              eventName = rawLine.slice(6).trim();
            } else if (rawLine.startsWith("data:")) {
              dataLines.push(rawLine.slice(5).trimStart());
            }
          }

          if (dataLines.length === 0) continue;
          const rawData = dataLines.join("\n");
          try {
            onEvent({ event: eventName, data: JSON.parse(rawData) });
          } catch {
            onEvent({ event: eventName, data: rawData });
          }
        }
      }

      if (!stopped) {
        scheduleReconnect();
      }
    } catch (err) {
      if (stopped) return;
      if ((err as { name?: string })?.name === "AbortError") return;
      scheduleReconnect();
    }
  };

  void connect();

  return () => {
    stopped = true;
    onStatusChange?.(false);
    if (timer !== null) window.clearTimeout(timer);
    activeController?.abort();
  };
}
