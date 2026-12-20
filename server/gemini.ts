import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

/**
 * Standard Gemini client for text, multimodal vision, and structured JSON cataloging.
 * Uses the Interactions API (ai.interactions.create) on the default endpoint.
 */
export const ai = new GoogleGenAI({
  apiKey: apiKey || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

/**
 * Dedicated v1beta Gemini client required for gemini-3.5-transcribe
 * and gemini-3.8-flash-lite-tts (speech_metadata / speech_config).
 */
export const audioAi = new GoogleGenAI({
  apiKey: apiKey || "",
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}
