import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Mic, Sparkles, Square } from "lucide-react";
import { LANGUAGES } from "../../i18n/translations.ts";
import { api } from "../../lib/api.ts";
import type {
  Artisan,
  CatalogOutput,
  CraftCategory,
  LanguageCode,
  Product,
} from "../../types/index.ts";
import { VoiceButton } from "../VoiceButton.tsx";

interface AiCataloguerPageProps {
  artisan: Artisan;
  products?: Product[];
  language: LanguageCode;
  onCreateListing?: () => void;
}

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const SAMPLE_NOTES: Record<LanguageCode, string> = {
  en: "Handwoven Banarasi mulberry silk saree with antique gold zari floral border. Crafted in Varanasi over 48 hours, 6.2m length with matching blouse piece.",
  hi: "वाराणसी में हाथ से बुनी गई शुद्ध बनारसी मलबरी सिल्क साड़ी, एंटीक गोल्ड जरी बॉर्डर के साथ। लंबाई 6.2 मीटर, मैचिंग ब्लाउज पीस सहित।",
  gu: "કચ્છની મહિલા કારીગરો દ્વારા હાથભરત કરેલી ઊની શાલ, અસલી મિરર વર્ક અને ભૌમિતિક ડિઝાઇન સાથે. શિયાળા માટે નરમ અને ગરમ.",
};

const CATEGORIES: Array<{ id: CraftCategory; label: string }> = [
  { id: "textile", label: "Textiles & Handloom" },
  { id: "pottery", label: "Pottery & Ceramics" },
  { id: "metalwork", label: "Metalwork & Brass" },
  { id: "wood", label: "Woodcraft" },
  { id: "jewelry", label: "Handmade Jewelry" },
];

export function AiCataloguerPage({
  artisan,
  products = [],
  language,
  onCreateListing,
}: AiCataloguerPageProps) {
  const [selectedProductId, setSelectedProductId] = useState("");
  const [inputLang, setInputLang] = useState<LanguageCode>(language);
  const [category, setCategory] = useState<CraftCategory>(artisan.craftFocus);
  const [transcript, setTranscript] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogOutput | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setInputLang(language);
  }, [language]);

  useEffect(() => {
    return () => {
      stopAllRecording();
    };
  }, []);

  function stopAllRecording() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setRecording(false);
  }

  async function toggleRecording() {
    setErrorMsg(null);
    if (recording) {
      stopAllRecording();
      return;
    }

    // Prefer live browser Web Speech API (supports en-IN, hi-IN, gu-IN)
    const SpeechCtor = getSpeechRecognitionCtor();
    if (SpeechCtor) {
      try {
        const rec = new SpeechCtor();
        rec.lang = LANGUAGES.find((l) => l.code === inputLang)?.locale || "en-IN";
        rec.continuous = true;
        rec.interimResults = true;
        const baseText = transcript.trim();
        rec.onresult = (ev) => {
          let finalChunk = "";
          let interimChunk = "";
          for (let i = 0; i < ev.results.length; i++) {
            const res = ev.results[i];
            if (res.isFinal) finalChunk += `${res[0].transcript} `;
            else interimChunk += res[0].transcript;
          }
          setTranscript(
            `${baseText ? `${baseText} ` : ""}${finalChunk}${interimChunk}`.trim()
          );
        };
        rec.onerror = (ev) => {
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setErrorMsg("Microphone access was blocked. Please allow mic permission in your browser.");
          }
          setRecording(false);
        };
        rec.onend = () => {
          setRecording(false);
        };
        recognitionRef.current = rec;
        rec.start();
        setRecording(true);
        return;
      } catch {
        // Fall through to MediaRecorder
      }
    }

    // Fallback: record audio and transcribe via backend API
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result !== "string") return;
          setTranscribing(true);
          try {
            const { transcript: text } = await api.transcribeAudio({
              audioBase64: reader.result,
              mimeType,
              languageHint: inputLang,
            });
            setTranscript((prev) => `${prev ? `${prev} ` : ""}${text}`.trim());
          } catch (err) {
            setErrorMsg(
              err instanceof Error
                ? err.message
                : "Could not transcribe audio. Please type your description."
            );
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg("Microphone access was blocked. Please allow mic permission or type below.");
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const text = transcript.trim();
    if (!text) {
      setErrorMsg("Please speak or type a craft description first, or load a sample.");
      return;
    }
    setErrorMsg(null);
    setGenerating(true);
    try {
      const { catalog: out } = await api.generateCatalog({
        transcript: text,
        sourceLanguage: inputLang,
      });
      setCatalog(out);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate AI catalogue."
      );
    } finally {
      setGenerating(false);
    }
  }

  function handleSelectProduct(productId: string) {
    setSelectedProductId(productId);
    const chosen = products.find((p) => p.id === productId);
    if (!chosen) return;
    setCategory(chosen.category);
    setTranscript(
      chosen.voiceTranscript ||
        chosen.descriptionEn ||
        chosen.titleEn ||
        ""
    );
    setErrorMsg(null);
  }

  function handleCopy(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-pb-mist border border-pb-border px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
            <Sparkles className="size-3 text-pb-ink" />
            Smart AI Cataloguer
          </p>
          <h1 className="seller-display text-2xl sm:text-3xl seller-heading mt-1">
            AI Catalogue Generator
          </h1>
          <p className="text-sm seller-muted max-w-2xl">
            Speak or type in English, Hindi, or Gujarati to generate a structured, bilingual B2B marketplace listing with HSN code, highlights, and tags.
          </p>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form + Voice Recorder */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 seller-card p-6 space-y-5"
        >
          {/* Select from My Products (matching Pricing Assistant) */}
          {products.length > 0 && (
            <div className="space-y-2">
              <label
                htmlFor="catalog-product-picker"
                className="block text-xs font-bold uppercase tracking-wider text-pb-ink-muted"
              >
                Select from My Products
              </label>
              <select
                id="catalog-product-picker"
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full h-11 px-4 rounded-full border border-pb-border bg-pb-paper text-sm font-medium text-pb-ink cursor-pointer focus:outline-none"
              >
                <option value="">Choose an existing product (optional)...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.titleEn}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-pb-ink-muted">
              Voice / Input Language
            </label>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setInputLang(l.code)}
                  className={`h-10 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                    inputLang === l.code
                      ? "bg-pb-ink border-pb-ink text-pb-paper"
                      : "bg-pb-paper border-pb-border text-pb-ink hover:bg-pb-mist"
                  }`}
                >
                  {l.nativeLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Voice Recording Control (same experience as Add New Product Step 2) */}
          <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-4 flex flex-col items-center gap-2.5 text-center">
            <button
              type="button"
              onClick={toggleRecording}
              disabled={transcribing}
              aria-label={
                transcribing
                  ? "Transcribing voice note"
                  : recording
                    ? "Stop recording"
                    : "Tap to speak"
              }
              className={`grid size-20 place-items-center rounded-full shadow-md transition-all cursor-pointer disabled:opacity-60 ${
                recording
                  ? "bg-red-600 text-white seller-pulse-ring"
                  : "seller-btn-primary"
              }`}
            >
              {transcribing ? (
                <Loader2 className="size-7 animate-spin" />
              ) : recording ? (
                <Square className="size-6 fill-white" />
              ) : (
                <Mic className="size-7" />
              )}
            </button>
            <span className="text-xs font-bold text-pb-ink">
              {transcribing
                ? "Transcribing audio..."
                : recording
                  ? "Listening... Tap to stop"
                  : "Tap to speak your product details"}
            </span>
            <p className="text-[11px] text-pb-ink-muted">
              Supports live voice in {LANGUAGES.find((l) => l.code === inputLang)?.englishName}
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="catalog-category"
              className="block text-xs font-bold uppercase tracking-wider text-pb-ink-muted"
            >
              Craft Category
            </label>
            <select
              id="catalog-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CraftCategory)}
              className="w-full h-11 px-4 rounded-full border border-pb-border bg-pb-paper text-sm font-medium text-pb-ink cursor-pointer focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="catalog-notes"
                className="text-xs font-bold uppercase tracking-wider text-pb-ink-muted"
              >
                Transcript / Description
              </label>
              <div className="flex items-center gap-2">
                {transcript && (
                  <VoiceButton
                    text={transcript}
                    language={inputLang}
                    offline={false}
                    compact
                    label="Listen"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setTranscript(SAMPLE_NOTES[inputLang]);
                    setErrorMsg(null);
                  }}
                  className="text-xs font-semibold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-2 cursor-pointer"
                >
                  Load sample
                </button>
              </div>
            </div>
            <textarea
              id="catalog-notes"
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your spoken words will appear here — or type material, technique, size, and making time..."
              className="w-full p-4 rounded-2xl border border-pb-border bg-pb-paper text-sm text-pb-ink placeholder:text-pb-ink-muted/70 focus:outline-none focus:border-pb-ink"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-4 py-3 text-xs font-medium text-pb-ink"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="seller-btn-primary w-full h-11 rounded-full text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Generating Catalogue...</span>
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                <span>Generate AI Catalogue</span>
              </>
            )}
          </button>
        </form>

        {/* Output Preview */}
        <div className="lg:col-span-7 seller-card p-6 space-y-5">
          {!catalog ? (
            <div className="py-16 text-center space-y-3">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-pb-mist border border-pb-border">
                <Sparkles className="size-6 text-pb-ink-muted" />
              </div>
              <h2 className="text-base font-bold text-pb-ink">
                Your generated catalogue will appear here
              </h2>
              <p className="text-xs text-pb-ink-muted max-w-sm mx-auto">
                Tap the microphone to describe your craft (or type it on the left), then click Generate AI Catalogue to create bilingual titles, descriptions, highlights, HSN code, and tags.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Titles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <OutputField
                  label="Buyer Title (English)"
                  value={catalog.titleEn}
                  copied={copiedKey === "titleEn"}
                  onCopy={() => handleCopy("titleEn", catalog.titleEn)}
                />
                <OutputField
                  label="Title (Hindi)"
                  value={catalog.titleHi}
                  copied={copiedKey === "titleHi"}
                  onCopy={() => handleCopy("titleHi", catalog.titleHi)}
                />
              </div>

              {/* Descriptions */}
              <OutputField
                label="Description (English)"
                value={catalog.descriptionEn}
                copied={copiedKey === "descEn"}
                onCopy={() => handleCopy("descEn", catalog.descriptionEn)}
              />
              <OutputField
                label="Description (Hindi)"
                value={catalog.descriptionHi}
                copied={copiedKey === "descHi"}
                onCopy={() => handleCopy("descHi", catalog.descriptionHi)}
              />

              {/* Key Highlights */}
              {catalog.bulletsEn?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
                    Key Highlights
                  </p>
                  <ul className="space-y-1.5 rounded-2xl bg-pb-mist/60 border border-pb-border p-4 text-sm text-pb-ink">
                    {catalog.bulletsEn.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="size-4 text-pb-ink shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Compliance & Meta */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <MetaPill label="HSN Code" value={catalog.hsnCode} mono />
                <MetaPill label="GeM Category" value={catalog.gemCategory} />
                <MetaPill label="Category" value={catalog.category} />
              </div>

              {/* Tags */}
              {catalog.tags?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
                    Search Tags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {catalog.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-pb-border bg-pb-mist px-3 py-1 text-xs font-medium text-pb-ink"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function OutputField({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-4 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
          {label}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded-full bg-pb-paper border border-pb-border px-2.5 py-0.5 text-[11px] font-semibold text-pb-ink hover:bg-pb-mist cursor-pointer"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <p className="text-sm text-pb-ink leading-relaxed">{value}</p>
    </div>
  );
}

function MetaPill({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-pb-ink-muted">
        {label}
      </p>
      <p className={`text-xs font-semibold text-pb-ink mt-0.5 ${mono ? "font-mono" : ""}`}>
        {value}
      </p>
    </div>
  );
}
