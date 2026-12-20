import { LANGUAGES } from "../i18n/translations.ts";
import type { LanguageCode } from "../types/index.ts";
import { api } from "./api.ts";

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Plays voice guidance using server-side Gemini TTS (gemini-3.8-flash-lite-tts)
 * and falls back gracefully to the browser's regional SpeechSynthesis voice if offline
 * or if the TTS endpoint is unavailable.
 */
export async function speakText(
  text: string,
  language: LanguageCode,
  options?: { offline?: boolean }
): Promise<"gemini" | "browser" | "unavailable"> {
  stopSpeaking();
  if (!text.trim()) return "unavailable";

  if (!options?.offline) {
    try {
      const { audioBase64, mimeType } = await api.tts(text, language);
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      currentAudio = audio;
      await audio.play();
      return "gemini";
    } catch {
      // Fall through cleanly to browser speech synthesis
    }
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    const locale = LANGUAGES.find((l) => l.code === language)?.locale || "en-IN";
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale;
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
    return "browser";
  }

  return "unavailable";
}
