import { useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { LanguageCode } from "../types/index.ts";
import { speakText, stopSpeaking } from "../lib/tts.ts";

interface VoiceButtonProps {
  text: string;
  language: LanguageCode;
  label?: string;
  offline?: boolean;
  compact?: boolean;
}

export function VoiceButton({
  text,
  language,
  label = "Listen",
  offline = false,
  compact = false,
}: VoiceButtonProps) {
  const [playing, setPlaying] = useState(false);

  const handleToggle = async () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    try {
      await speakText(text, language, { offline });
    } finally {
      // Allow brief audio playback state before auto-resetting icon
      setTimeout(() => setPlaying(false), Math.min(8000, Math.max(1800, text.length * 55)));
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={playing ? "Stop audio" : label}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-white hover:bg-panel text-ink font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
        compact ? "min-h-[40px] px-3 text-xs" : "min-h-[44px] px-4 text-sm"
      }`}
    >
      {playing ? (
        <Square className="w-3.5 h-3.5 text-brand fill-brand shrink-0" />
      ) : (
        <Volume2 className="w-4 h-4 text-brand shrink-0" />
      )}
      <span>{playing ? "Stop" : label}</span>
    </button>
  );
}
