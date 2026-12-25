/**
 * Legacy Node AI services removed.
 * All AI processing (image enhancement, transcription, cataloging, pricing, search, translate)
 * now runs exclusively inside the Java Spring Boot backend (com.kalasetu.api).
 */
const MOVED_MSG =
  "Legacy Node AI endpoint disabled. Use the Java Spring Boot backend (/api/ai/*) instead.";

export async function analyzeCraftImage(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function checkEnhanceService(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function transcribeVoiceNote(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function generateCatalogListing(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function suggestFairPrice(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function buyerNaturalSearch(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function translateChatText(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}

export async function synthesizeSpeech(_params?: unknown): Promise<never> {
  throw new Error(MOVED_MSG);
}
