import type { Product } from "../types/index.ts";

const QUEUE_KEY = "kalasetu_offline_queue_v1";

export interface QueuedListing {
  localId: string;
  queuedAt: string;
  payload: Partial<Product>;
}

export function loadOfflineQueue(): QueuedListing[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(items: QueuedListing[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Handle quota exceeded on low-storage Android devices silently
  }
}

export function enqueueOfflineListing(payload: Partial<Product>): QueuedListing {
  const entry: QueuedListing = {
    localId: `offline-${Date.now()}`,
    queuedAt: new Date().toISOString(),
    payload,
  };
  const current = loadOfflineQueue();
  saveOfflineQueue([entry, ...current]);
  return entry;
}

export function removeFromOfflineQueue(localId: string): QueuedListing[] {
  const next = loadOfflineQueue().filter((item) => item.localId !== localId);
  saveOfflineQueue(next);
  return next;
}
