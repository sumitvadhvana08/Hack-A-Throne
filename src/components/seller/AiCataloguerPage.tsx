import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Mic, Package, Save, Sparkles, Square } from "lucide-react";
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
  onProductUpdated?: (product: Product) => void;
  onViewProducts?: () => void;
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
  onProductUpdated,
  onViewProducts,
}: AiCataloguerPageProps) {
  const [selectedProductId, setSelectedProductId] = useState("");
  const [inputLang, setInputLang] = useState<LanguageCode>(language);
  const [category, setCategory] = useState<CraftCategory>(artisan.craftFocus);
  const [transcript, setTranscript] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogOutput | null>(null);
  const [bulletsEnText, setBulletsEnText] = useState("");
  const [bulletsHiText, setBulletsHiText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [materialsText, setMaterialsText] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;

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
      setErrorMsg("Please speak or type a craft description first.");
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setGenerating(true);
    try {
      const { catalog: out } = await api.generateCatalog({
        transcript: text,
        sourceLanguage: inputLang,
        category,
      });
      setCatalog(out);
      setCategory(out.category);
      setBulletsEnText((out.bulletsEn || []).join("\n"));
      setBulletsHiText((out.bulletsHi || []).join("\n"));
      setTagsText((out.tags || []).join(", "));
      setMaterialsText((out.materials || []).join(", "));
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
    setErrorMsg(null);
    setSuccessMsg(null);
    const chosen = products.find((p) => p.id === productId);
    if (!chosen) return;
    setCategory(chosen.category);
    setTranscript(
      chosen.voiceTranscript ||
        chosen.descriptionEn ||
        chosen.titleEn ||
        ""
    );
    setCatalog({
      titleEn: chosen.titleEn || "",
      titleHi: chosen.titleHi || "",
      descriptionEn: chosen.descriptionEn || "",
      descriptionHi: chosen.descriptionHi || "",
      bulletsEn: chosen.bulletsEn || [],
      bulletsHi: chosen.bulletsHi || [],
      tags: chosen.tags || [],
      materials: chosen.materials || [],
      category: chosen.category,
      hsnCode: chosen.hsnCode || "",
      gemCategory: chosen.gemCategory || "",
      detectedLanguage: chosen.sourceLanguage || inputLang,
      artisanConfirmText: chosen.titleEn || "",
    });
    setBulletsEnText((chosen.bulletsEn || []).join("\n"));
    setBulletsHiText((chosen.bulletsHi || []).join("\n"));
    setTagsText((chosen.tags || []).join(", "));
    setMaterialsText((chosen.materials || []).join(", "));
  }

  function updateCatalogField<K extends keyof CatalogOutput>(
    field: K,
    value: CatalogOutput[K]
  ) {
    setCatalog((prev) => (prev ? { ...prev, [field]: value } : prev));
    setSuccessMsg(null);
  }

  async function handleSaveToProduct() {
    if (!selectedProductId) {
      setErrorMsg("Please select a product first so changes can be saved directly to it.");
      return;
    }
    if (!catalog) {
      setErrorMsg("Generate or load a catalogue first.");
      return;
    }
    const cleanTitleEn = catalog.titleEn.trim();
    if (!cleanTitleEn) {
      setErrorMsg("English product title is required before saving.");
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const bulletsEn = bulletsEnText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const bulletsHi = bulletsHiText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const tags = tagsText
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean);
      const materials = materialsText
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);

      const { product: updated } = await api.updateProduct(selectedProductId, {
        titleEn: cleanTitleEn,
        titleHi: catalog.titleHi.trim() || cleanTitleEn,
        descriptionEn: catalog.descriptionEn.trim(),
        descriptionHi: catalog.descriptionHi.trim(),
        bulletsEn,
        bulletsHi: bulletsHi.length ? bulletsHi : bulletsEn,
        tags,
        materials,
        category,
        hsnCode: catalog.hsnCode.trim(),
        gemCategory: catalog.gemCategory.trim(),
        voiceTranscript: transcript.trim(),
        sourceLanguage: inputLang,
      });

      onProductUpdated?.(updated);
      setSuccessMsg(`Saved directly to "${updated.titleEn}". No copy-paste needed!`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not save changes to the product."
      );
    } finally {
      setSaving(false);
    }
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
              {/* Direct Save Bar */}
              <div className="rounded-2xl border border-pb-border bg-pb-mist/60 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-pb-ink">
                      {selectedProduct
                        ? `Editing: ${selectedProduct.titleEn}`
                        : "Apply directly to a product"}
                    </p>
                    <p className="text-[11px] text-pb-ink-muted">
                      Edit any field below and save straight to your product listing — no copy-paste required.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveToProduct}
                    disabled={saving || !selectedProductId}
                    className="seller-btn-primary h-10 px-5 rounded-full text-xs inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="size-3.5" />
                        <span>Save to Product</span>
                      </>
                    )}
                  </button>
                </div>

                {!selectedProductId && products.length > 0 && (
                  <select
                    aria-label="Choose product to update"
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="w-full h-10 px-4 rounded-full border border-pb-border bg-pb-paper text-xs font-medium text-pb-ink cursor-pointer focus:outline-none"
                  >
                    <option value="">Select the product to save these changes to...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.titleEn}
                      </option>
                    ))}
                  </select>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-pb-ink flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {successMsg}
                    </span>
                    {onViewProducts && (
                      <button
                        type="button"
                        onClick={onViewProducts}
                        className="inline-flex items-center gap-1 rounded-full bg-pb-paper border border-pb-border px-3 py-1 text-[11px] font-semibold text-pb-ink hover:bg-pb-mist cursor-pointer"
                      >
                        <Package className="size-3" />
                        View in My Products
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Titles (directly editable) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <EditableOutputField
                  label="Buyer Title (English)"
                  value={catalog.titleEn}
                  onChange={(v) => updateCatalogField("titleEn", v)}
                  copied={copiedKey === "titleEn"}
                  onCopy={() => handleCopy("titleEn", catalog.titleEn)}
                />
                <EditableOutputField
                  label="Title (Hindi)"
                  value={catalog.titleHi}
                  onChange={(v) => updateCatalogField("titleHi", v)}
                  copied={copiedKey === "titleHi"}
                  onCopy={() => handleCopy("titleHi", catalog.titleHi)}
                />
              </div>

              {/* Descriptions (directly editable) */}
              <EditableOutputField
                label="Description (English)"
                value={catalog.descriptionEn}
                onChange={(v) => updateCatalogField("descriptionEn", v)}
                multiline
                rows={4}
                copied={copiedKey === "descEn"}
                onCopy={() => handleCopy("descEn", catalog.descriptionEn)}
              />
              <EditableOutputField
                label="Description (Hindi)"
                value={catalog.descriptionHi}
                onChange={(v) => updateCatalogField("descriptionHi", v)}
                multiline
                rows={4}
                copied={copiedKey === "descHi"}
                onCopy={() => handleCopy("descHi", catalog.descriptionHi)}
              />

              {/* Key Highlights (directly editable, one per line) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <EditableOutputField
                  label="Key Highlights (English, one per line)"
                  value={bulletsEnText}
                  onChange={setBulletsEnText}
                  multiline
                  rows={4}
                  placeholder="Handcrafted by skilled artisans..."
                  copied={copiedKey === "bulletsEn"}
                  onCopy={() => handleCopy("bulletsEn", bulletsEnText)}
                />
                <EditableOutputField
                  label="Key Highlights (Hindi, one per line)"
                  value={bulletsHiText}
                  onChange={setBulletsHiText}
                  multiline
                  rows={4}
                  placeholder="कुशल कारीगरों द्वारा हस्तनिर्मित..."
                  copied={copiedKey === "bulletsHi"}
                  onCopy={() => handleCopy("bulletsHi", bulletsHiText)}
                />
              </div>

              {/* Compliance & Meta (directly editable) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-3 space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-pb-ink-muted">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={catalog.hsnCode}
                    onChange={(e) => updateCatalogField("hsnCode", e.target.value)}
                    className="w-full rounded-lg border border-pb-border bg-pb-paper px-2.5 py-1.5 font-mono text-xs font-semibold text-pb-ink focus:outline-none focus:border-pb-ink"
                  />
                </div>
                <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-3 space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-pb-ink-muted">
                    GeM Category
                  </label>
                  <input
                    type="text"
                    value={catalog.gemCategory}
                    onChange={(e) => updateCatalogField("gemCategory", e.target.value)}
                    className="w-full rounded-lg border border-pb-border bg-pb-paper px-2.5 py-1.5 text-xs font-semibold text-pb-ink focus:outline-none focus:border-pb-ink"
                  />
                </div>
                <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-3 space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-pb-ink-muted">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const next = e.target.value as CraftCategory;
                      setCategory(next);
                      updateCatalogField("category", next);
                    }}
                    className="w-full rounded-lg border border-pb-border bg-pb-paper px-2 py-1.5 text-xs font-semibold text-pb-ink focus:outline-none focus:border-pb-ink cursor-pointer"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Materials & Tags (directly editable) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <EditableOutputField
                  label="Materials (comma separated)"
                  value={materialsText}
                  onChange={setMaterialsText}
                  placeholder="cotton, natural dye"
                  copied={copiedKey === "materials"}
                  onCopy={() => handleCopy("materials", materialsText)}
                />
                <EditableOutputField
                  label="Search Tags (comma separated)"
                  value={tagsText}
                  onChange={setTagsText}
                  placeholder="handloom, saree, handmade"
                  copied={copiedKey === "tags"}
                  onCopy={() => handleCopy("tags", tagsText)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EditableOutputField({
  label,
  value,
  onChange,
  copied,
  onCopy,
  multiline = false,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  copied: boolean;
  onCopy: () => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="rounded-2xl border border-pb-border bg-pb-mist/50 p-4 space-y-2">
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
      {multiline ? (
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-pb-border bg-pb-paper px-3 py-2 text-sm text-pb-ink leading-relaxed focus:outline-none focus:border-pb-ink"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-pb-border bg-pb-paper px-3 py-2 text-sm text-pb-ink focus:outline-none focus:border-pb-ink"
        />
      )}
    </div>
  );
}
