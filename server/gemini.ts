/**
 * Legacy Node Gemini client removed.
 * All Gemini AI calls now run exclusively inside the Java Spring Boot backend (com.kalasetu.api).
 */
export function isGeminiConfigured(): boolean {
  return false;
}
