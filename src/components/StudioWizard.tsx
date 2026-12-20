import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Download,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import { LANGUAGES, TRANSLATIONS } from "../i18n/translations.ts";
import { api } from "../lib/api.ts";
import {
  enhanceProductImage,
  exportResizedDownload,
  inspectVideoFrame,
  type CameraTelemetry,
} from "../lib/imageProcessor.ts";
import type {
  Artisan,
  AspectFormat,
  BackdropStyle,
  CatalogOutput,
  CraftCategory,
  ImageAnalysisOutput,
  LanguageCode,
  PricingResponse,
  Product,
} from "../types/index.ts";
import { VoiceButton } from "./VoiceButton.tsx";

const SAMPLE_PHOTOS: Array<{ label: string; category: CraftCategory; url: string }> = [
  {
    label: "Banarasi Silk",
    category: "textile",
    url: "/src/assets/images/craft_banarasi_silk_1797765146892.jpg",
  },
  {
    label: "Blue Pottery",
    category: "pottery",
    url: "/src/assets/images/craft_blue_pottery_1797765149344.jpg",
  },
  {
    label: "Dhokra Brass",
    category: "metalwork",
    url: "/src/assets/images/craft_dhokra_brass_1797765148418.jpg",
  },
  {
    label: "Kutch Shawl",
    category: "textile",
    url: "/src/assets/images/craft_kutch_shawl_1797765150017.jpg",
  },
  {
    label: "Rosewood Elephant",
    category: "wood",
    url: "/src/assets/images/craft_wooden_elephant_1797765149498.jpg",
  },
  {
    label: "Terracotta Necklace",
    category: "jewelry",
    url: "/src/assets/images/craft_terracotta_necklace_1797765148686.jpg",
  },
];

interface StudioWizardProps {
  artisan: Artisan;
  language: LanguageCode;
  offlineMode: boolean;
  geminiConfigured: boolean;
  onClose: () => void;
  onPublished: (product: Product) => void;
  onQueuedOffline: (draft: Partial<Product>) => void;
}

export function StudioWizard({
  artisan,
  language,
  offlineMode,
  geminiConfigured,
  onClose,
  onPublished,
  onQueuedOffline,
}: StudioWizardProps) {
  const t = TRANSLATIONS[language];
  const w = t.wizard;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Photo Studio State
  const [category, setCategory] = useState<CraftCategory>(artisan.craftFocus);
  const [rawImageUrl, setRawImageUrl] = useState<string>(SAMPLE_PHOTOS[1].url);
  const [enhancedImageUrl, setEnhancedImageUrl] = useState<string>("");
  const [backdrop, setBackdrop] = useState<BackdropStyle>("white");
  const [format, setFormat] = useState<AspectFormat>("4:3");
  const [sliderPos, setSliderPos] = useState<number>(58);
  const [enhancing, setEnhancing] = useState(false);
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysisOutput | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [telemetry, setTelemetry] = useState<CameraTelemetry>({
    brightness: 140,
    sharpness: 14,
    centeringOk: true,
    hintKey: "guidanceReady",
  });

  // Step 2: Voice Cataloger State
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [transcript, setTranscript] = useState<string>("");
  const [transcribing, setTranscribing] = useState(false);
  const [cataloging, setCataloging] = useState(false);
  const [catalog, setCatalog] = useState<CatalogOutput | null>(null);
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descHi, setDescHi] = useState("");
  const [bulletsEn, setBulletsEn] = useState<string[]>([]);
  const [bulletsHi, setBulletsHi] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [materials, setMaterials] = useState<string[]>([]);
  const [hsnCode, setHsnCode] = useState("6913");
  const [gemCategory, setGemCategory] = useState("Handicraft Decorative Ceramics & Pottery");

  // Step 3: Pricing State
  const [rawMaterialCost, setRawMaterialCost] = useState(420);
  const [laborHours, setLaborHours] = useState(9);
  const [hourlyRate, setHourlyRate] = useState(60);
  const [packagingCost, setPackagingCost] = useState(100);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingResult, setPricingResult] = useState<PricingResponse | null>(null);
  const [finalPrice, setFinalPrice] = useState(1580);

  // Step 4: Publish State
  const [stock, setStock] = useState(15);
  const [moq, setMoq] = useState(4);
  const [publishing, setPublishing] = useState(false);

  // Auto-enhance photo whenever source/backdrop/format/category changes
  useEffect(() => {
    let active = true;
    setEnhancing(true);
    enhanceProductImage(rawImageUrl, { backdrop, format, category, outputSize: 900 })
      .then((out) => {
        if (active) setEnhancedImageUrl(out);
      })
      .catch(() => {
        if (active) setEnhancedImageUrl(rawImageUrl);
      })
      .finally(() => {
        if (active) setEnhancing(false);
      });
    return () => {
      active = false;
    };
  }, [rawImageUrl, backdrop, format, category]);

  // Camera live guidance loop
  useEffect(() => {
    if (!cameraOpen || !videoRef.current) return;
    const id = window.setInterval(() => {
      if (videoRef.current) {
        setTelemetry(inspectVideoFrame(videoRef.current));
      }
    }, 650);
    return () => window.clearInterval(id);
  }, [cameraOpen]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  async function startCamera() {
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1080 }, height: { ideal: 810 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setErrorMsg("Camera access unavailable on this device. Please upload a photo or pick a sample craft.");
    }
  }

  function captureFromCamera() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 800;
    canvas.height = video.videoHeight || 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setRawImageUrl(canvas.toDataURL("image/jpeg", 0.86));
    stopCamera();
    setImageAnalysis(null);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawImageUrl(reader.result);
        setImageAnalysis(null);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyzePhoto() {
    setErrorMsg(null);
    if (offlineMode) {
      setErrorMsg("You are in Offline Mode. On-device studio cleanup still works; reconnect for Gemini photo coaching.");
      return;
    }
    setAnalyzingImage(true);
    try {
      const imageBase64 = enhancedImageUrl || rawImageUrl;
      const { analysis } = await api.analyzeImage({
        imageBase64,
        categoryHint: category,
        language,
      });
      setImageAnalysis(analysis);
      setBackdrop(analysis.recommendedBackdrop);
      setCategory(analysis.detectedCraft);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not analyze photo.");
    } finally {
      setAnalyzingImage(false);
    }
  }

  async function toggleRecording() {
    setErrorMsg(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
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
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result !== "string") return;
          if (offlineMode) {
            setErrorMsg("Voice note saved locally while offline. Edit or load sample text to keep drafting.");
            return;
          }
          setTranscribing(true);
          try {
            const { transcript: text } = await api.transcribeAudio({
              audioBase64: reader.result,
              mimeType,
              languageHint: language,
            });
            setTranscript(text);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Transcription failed.");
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
      setErrorMsg("Microphone permission blocked. Tap 'Load Sample Voice Note' or type your product description.");
    }
  }

  async function handleGenerateCatalog() {
    setErrorMsg(null);
    const activeTranscript = transcript.trim() || t.sampleVoiceTranscript;
    if (!transcript.trim()) setTranscript(activeTranscript);

    if (offlineMode) {
      setErrorMsg("Offline Mode active: we created a quick local draft. Sync when online to run full Gemini bilingual SEO cataloging.");
      setTitleEn(`Handcrafted ${t.categories[category]} Piece`);
      setTitleHi(`हस्तनिर्मित ${TRANSLATIONS.hi.categories[category]}`);
      setDescEn(activeTranscript);
      setDescHi(activeTranscript);
      setBulletsEn(["Handmade by cluster artisan", "Custom bulk order packaging available"]);
      setBulletsHi(["समूह कारीगर द्वारा हस्तनिर्मित", "थोक पैकिंग उपलब्ध"]);
      setTags([category, "handmade", artisan.state.toLowerCase()]);
      setMaterials([category]);
      return;
    }

    setCataloging(true);
    try {
      const { catalog: out } = await api.generateCatalog({
        transcript: activeTranscript,
        sourceLanguage: language,
        imageBase64: enhancedImageUrl.startsWith("data:") ? enhancedImageUrl : undefined,
      });
      setCatalog(out);
      setTitleEn(out.titleEn);
      setTitleHi(out.titleHi);
      setDescEn(out.descriptionEn);
      setDescHi(out.descriptionHi);
      setBulletsEn(out.bulletsEn);
      setBulletsHi(out.bulletsHi);
      setTags(out.tags);
      setMaterials(out.materials);
      setCategory(out.category);
      setHsnCode(out.hsnCode);
      setGemCategory(out.gemCategory);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not generate listing.");
    } finally {
      setCataloging(false);
    }
  }

  async function handleSuggestPrice() {
    setErrorMsg(null);
    setPricingLoading(true);
    try {
      const { pricing } = await api.suggestPrice({
        title: titleEn || `${category} handicraft`,
        description: descEn || transcript,
        category,
        materials: materials.length ? materials : [category],
        rawMaterialCost,
        laborHours,
        hourlyLaborRate: hourlyRate,
        packagingCost,
        language,
      });
      setPricingResult(pricing);
      setFinalPrice(pricing.suggestedPrice);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Pricing lookup failed.");
    } finally {
      setPricingLoading(false);
    }
  }

  async function handlePublish(saveOfflineOnly = false) {
    setErrorMsg(null);
    const payload: Partial<Product> = {
      artisanId: artisan.id,
      category,
      imageUrl: enhancedImageUrl || rawImageUrl,
      originalImageUrl: rawImageUrl,
      titleEn: titleEn.trim() || `Handcrafted ${t.categories[category]} Item`,
      titleHi: titleHi.trim() || titleEn.trim() || `हस्तनिर्मित ${TRANSLATIONS.hi.categories[category]}`,
      descriptionEn: descEn.trim() || transcript.trim() || "Handcrafted directly by a verified cluster artisan.",
      descriptionHi: descHi.trim() || descEn.trim() || transcript.trim(),
      bulletsEn: bulletsEn.length ? bulletsEn : ["Handcrafted in small batches", "Direct from artisan cluster"],
      bulletsHi: bulletsHi.length ? bulletsHi : ["कारीगर समूह से सीधे निर्मित", "थोक ऑर्डर के लिए तैयार"],
      tags: tags.length ? tags : [category, "handmade"],
      materials: materials.length ? materials : [category],
      hsnCode,
      gemCategory,
      rawMaterialCost,
      laborHours,
      hourlyLaborRate: hourlyRate,
      packagingCost,
      suggestedPrice: pricingResult?.suggestedPrice || finalPrice,
      priceRangeMin: pricingResult?.fairRangeMin || Math.round(finalPrice * 0.88),
      priceRangeMax: pricingResult?.fairRangeMax || Math.round(finalPrice * 1.14),
      price: finalPrice,
      moq,
      stock,
      published: true,
      dataOrigin: catalog ? "live_gemini" : "simulated_seed",
      voiceTranscript: transcript,
      sourceLanguage: language,
      pricingReason: pricingResult?.reasonText,
    };

    if (saveOfflineOnly || offlineMode) {
      onQueuedOffline(payload);
      onClose();
      return;
    }

    setPublishing(true);
    try {
      const { product } = await api.createProduct(payload);
      onPublished(product);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not publish listing.");
    } finally {
      setPublishing(false);
    }
  }

  const stepLabels = [
    { id: 1 as const, label: w.stepPhoto },
    { id: 2 as const, label: w.stepVoice },
    { id: 3 as const, label: w.stepPrice },
    { id: 4 as const, label: w.stepPublish },
  ];

  const langObj = LANGUAGES.find((l) => l.code === language);

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-4xl max-h-[94vh] bg-white sm:rounded-2xl rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-ink truncate">{w.title}</h2>
            <p className="text-xs text-ink-muted truncate">
              {artisan.name} · {artisan.cluster} · {langObj?.nativeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close wizard"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-panel text-ink cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-5 py-3 border-b border-hairline bg-panel grid grid-cols-4 gap-2 shrink-0">
          {stepLabels.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer truncate ${
                step === s.id
                  ? "bg-brand text-white"
                  : step > s.id
                    ? "bg-white text-brand border border-hairline"
                    : "text-ink-muted hover:bg-white/60"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start justify-between gap-3">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {offlineMode && (
            <div className="p-3 rounded-xl bg-panel border border-hairline text-xs text-ink flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Offline simulation active — photo enhancement works on-device and listings queue locally.</span>
            </div>
          )}

          {/* STEP 1: AI IMAGE STUDIO */}
          {step === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                {cameraOpen ? (
                  <div className="relative rounded-2xl overflow-hidden bg-ink aspect-[4/3]">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    {/* Centering frame overlay */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="w-[68%] h-[68%] border-2 border-dashed border-white/80 rounded-xl" />
                    </div>
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 bg-ink/75 text-white px-3 py-2 rounded-lg text-xs">
                      <span>{w[telemetry.hintKey]}</span>
                      <span className="font-mono tabular-nums">
                        Light {telemetry.brightness} · Sharp {telemetry.sharpness}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={captureFromCamera}
                        className="min-h-[48px] px-6 bg-white text-ink font-semibold rounded-xl shadow cursor-pointer flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4" />
                        {w.capturePhoto}
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="min-h-[48px] px-4 bg-ink/80 text-white rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Interactive Before / After Slider */}
                    <div className="relative rounded-2xl overflow-hidden border border-hairline bg-panel aspect-[4/3] select-none">
                      <img
                        src={rawImageUrl}
                        alt="Original photo"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      {enhancedImageUrl && (
                        <div
                          className="absolute inset-0 overflow-hidden"
                          style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                        >
                          <img
                            src={enhancedImageUrl}
                            alt="Studio enhanced photo"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-brand pointer-events-none"
                        style={{ left: `${sliderPos}%` }}
                      />
                      <div className="absolute top-3 left-3 text-xs font-medium bg-white/90 text-ink px-2.5 py-1 rounded-md">
                        {w.before}
                      </div>
                      <div className="absolute top-3 right-3 text-xs font-medium bg-brand/95 text-white px-2.5 py-1 rounded-md">
                        {enhancing ? "Enhancing..." : w.after}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-ink-muted shrink-0">{w.before}</span>
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={sliderPos}
                        onChange={(e) => setSliderPos(Number(e.target.value))}
                        aria-label="Before and after comparison slider"
                        className="flex-1 accent-brand cursor-pointer"
                      />
                      <span className="text-xs text-ink-muted shrink-0">{w.after}</span>
                    </div>
                  </div>
                )}

                {/* Sample craft thumbnails */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-ink-muted">{w.useSample}</p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {SAMPLE_PHOTOS.map((sample) => (
                      <button
                        key={sample.url}
                        type="button"
                        onClick={() => {
                          setRawImageUrl(sample.url);
                          setCategory(sample.category);
                          setImageAnalysis(null);
                        }}
                        className={`rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                          rawImageUrl === sample.url
                            ? "border-brand ring-2 ring-brand/25"
                            : "border-hairline hover:border-ink-muted"
                        }`}
                        title={sample.label}
                      >
                        <img
                          src={sample.url}
                          alt={sample.label}
                          className="w-full aspect-square object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="min-h-[48px] px-3 rounded-xl bg-brand text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-brand-hover cursor-pointer"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span className="truncate">{w.openCamera}</span>
                  </button>
                  <label className="min-h-[48px] px-3 rounded-xl border border-hairline bg-white text-ink text-sm font-semibold flex items-center justify-center gap-2 hover:bg-panel cursor-pointer">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate">{w.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Craft Category Preset */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">Craft Type</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(t.categories) as CraftCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`min-h-[40px] px-3 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer truncate ${
                          category === cat
                            ? "bg-brand text-white"
                            : "bg-panel text-ink hover:bg-hairline/70"
                        }`}
                      >
                        {t.categories[cat]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Backdrop & Format */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">Studio Backdrop</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "white", label: w.backdropWhite },
                        { id: "stone", label: w.backdropStone },
                        { id: "linen", label: w.backdropLinen },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBackdrop(opt.id)}
                        className={`min-h-[40px] px-2 rounded-lg text-xs font-medium border cursor-pointer truncate ${
                          backdrop === opt.id
                            ? "border-brand bg-brand/5 text-brand"
                            : "border-hairline bg-white text-ink-muted hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">Marketplace Crop</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["1:1", "4:3", "4:5"] as AspectFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormat(fmt)}
                        className={`min-h-[40px] rounded-lg text-xs font-mono font-medium border cursor-pointer ${
                          format === fmt
                            ? "border-brand bg-brand/5 text-brand"
                            : "border-hairline bg-white text-ink-muted"
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* AI Image Analysis Button */}
                <div className="pt-2 border-t border-hairline space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleAnalyzePhoto}
                      disabled={analyzingImage}
                      className="min-h-[44px] flex-1 px-4 rounded-xl border border-brand text-brand text-sm font-semibold hover:bg-brand/5 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {analyzingImage && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{w.analyzePhoto}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!enhancedImageUrl) return;
                        exportResizedDownload(enhancedImageUrl, 1080, format, "kalasetu-studio");
                      }}
                      title={w.exportSizes}
                      className="min-h-[44px] px-3 rounded-xl border border-hairline text-ink text-xs font-medium hover:bg-panel flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>1080px</span>
                    </button>
                  </div>

                  {imageAnalysis && (
                    <div className="p-3.5 rounded-xl bg-panel space-y-2 text-xs text-ink">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {imageAnalysis.qualityScoreLabel.replace("_", " ")} · {t.categories[imageAnalysis.detectedCraft]}
                        </span>
                        <VoiceButton
                          text={imageAnalysis.spokenTip}
                          language={language}
                          offline={offlineMode}
                          compact
                          label={t.studio.listenWelcome}
                        />
                      </div>
                      <p className="text-ink-muted leading-relaxed">{imageAnalysis.spokenTip}</p>
                      <p className="text-ink-muted">{imageAnalysis.lightingFeedback}</p>
                    </div>
                  )}

                  {!geminiConfigured && (
                    <p className="text-[11px] text-ink-muted">
                      On-device canvas studio active. Configure GEMINI_API_KEY in Secrets for live Gemini photo coaching.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: MULTILINGUAL VOICE CATALOGER */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-5 p-5 rounded-2xl bg-panel space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">
                      {langObj?.nativeLabel} ({langObj?.englishName})
                    </span>
                    <VoiceButton
                      text={t.sampleVoiceTranscript}
                      language={language}
                      offline={offlineMode}
                      compact
                      label={t.studio.listenWelcome}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={toggleRecording}
                    disabled={transcribing}
                    className={`w-full min-h-[72px] rounded-2xl font-semibold text-base flex items-center justify-center gap-3 transition-colors cursor-pointer ${
                      recording
                        ? "bg-red-700 text-white"
                        : "bg-brand text-white hover:bg-brand-hover"
                    }`}
                  >
                    {transcribing ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : recording ? (
                      <Square className="w-6 h-6 fill-white" />
                    ) : (
                      <Mic className="w-6 h-6" />
                    )}
                    <span>
                      {transcribing
                        ? "Transcribing..."
                        : recording
                          ? w.recordStop
                          : w.recordStart}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTranscript(t.sampleVoiceTranscript)}
                    className="w-full min-h-[44px] rounded-xl border border-hairline bg-white text-ink text-xs font-semibold hover:bg-hairline/40 cursor-pointer"
                  >
                    {w.sampleVoice}
                  </button>

                  <p className="text-xs text-ink-muted leading-relaxed">
                    Pipeline: Voice audio → Gemini 3.5 Transcribe → Confirm text → Gemini Helium structured JSON in English & Hindi + HSN/GeM fields.
                  </p>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-ink">{w.transcriptLabel}</span>
                    <textarea
                      rows={4}
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                      placeholder={t.sampleVoiceTranscript}
                      className="w-full rounded-xl border border-hairline p-3.5 text-sm leading-relaxed text-ink bg-white"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleGenerateCatalog}
                    disabled={cataloging}
                    className="min-h-[48px] px-6 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {cataloging && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{w.generateListing}</span>
                  </button>

                  {catalog?.artisanConfirmText && (
                    <div className="p-3.5 rounded-xl bg-panel flex items-center justify-between gap-3">
                      <p className="text-sm text-ink">{catalog.artisanConfirmText}</p>
                      <VoiceButton
                        text={catalog.artisanConfirmText}
                        language={language}
                        offline={offlineMode}
                        compact
                        label={t.studio.listenWelcome}
                      />
                    </div>
                  )}
                </div>
              </div>

              {(titleEn || titleHi) && (
                <div className="pt-5 border-t border-hairline grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink-muted">{w.titleEnLabel}</span>
                    <input
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-lg border border-hairline text-sm text-ink"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink-muted">{w.titleHiLabel}</span>
                    <input
                      value={titleHi}
                      onChange={(e) => setTitleHi(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-lg border border-hairline text-sm text-ink"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink-muted">Description (English)</span>
                    <textarea
                      rows={3}
                      value={descEn}
                      onChange={(e) => setDescEn(e.target.value)}
                      className="w-full p-3 rounded-lg border border-hairline text-sm text-ink"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink-muted">Description (Hindi)</span>
                    <textarea
                      rows={3}
                      value={descHi}
                      onChange={(e) => setDescHi(e.target.value)}
                      className="w-full p-3 rounded-lg border border-hairline text-sm text-ink"
                    />
                  </label>
                  <div className="md:col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <span>HSN: <strong className="font-mono text-ink">{hsnCode}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>GeM Category: <strong className="text-ink">{gemCategory}</strong></span>
                    {tags.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Tags: {tags.join(", ")}</span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: DYNAMIC PRICING ASSISTANT */}
          {step === 3 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-5">
                <SliderField
                  label={w.rawMaterialCost}
                  value={rawMaterialCost}
                  min={50}
                  max={6000}
                  step={50}
                  prefix="₹"
                  quickPicks={[200, 420, 900, 2600]}
                  onChange={setRawMaterialCost}
                />
                <SliderField
                  label={w.laborHours}
                  value={laborHours}
                  min={1}
                  max={80}
                  step={1}
                  suffix=" hrs"
                  quickPicks={[4, 9, 18, 40]}
                  onChange={setLaborHours}
                />
                <SliderField
                  label={w.hourlyRate}
                  value={hourlyRate}
                  min={30}
                  max={250}
                  step={5}
                  prefix="₹"
                  quickPicks={[50, 65, 90, 120]}
                  onChange={setHourlyRate}
                />
                <SliderField
                  label={w.packagingCost}
                  value={packagingCost}
                  min={20}
                  max={500}
                  step={10}
                  prefix="₹"
                  quickPicks={[50, 100, 150, 250]}
                  onChange={setPackagingCost}
                />

                <button
                  type="button"
                  onClick={handleSuggestPrice}
                  disabled={pricingLoading}
                  className="w-full min-h-[48px] rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {pricingLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{w.calculatePrice}</span>
                </button>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <div className="p-5 rounded-2xl bg-panel space-y-4">
                  {pricingResult ? (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-ink-muted">{w.suggestedPrice}</p>
                          <p className="font-mono text-3xl font-semibold text-brand tabular-nums mt-0.5">
                            ₹{pricingResult.suggestedPrice.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-ink-muted mt-1 tabular-nums">
                            {w.fairRange}: ₹{pricingResult.fairRangeMin.toLocaleString("en-IN")} – ₹{pricingResult.fairRangeMax.toLocaleString("en-IN")} · +{pricingResult.trendAdjustmentPct}% seasonal trend
                          </p>
                        </div>
                        <VoiceButton
                          text={pricingResult.reasonText}
                          language={language}
                          offline={offlineMode}
                          compact
                          label={t.studio.listenWelcome}
                        />
                      </div>

                      <p className="text-sm text-ink leading-relaxed">{pricingResult.reasonText}</p>

                      {/* Cost breakdown strip */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-hairline text-xs tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Material</span>
                          <span className="font-mono text-ink">₹{pricingResult.breakdown.rawMaterial.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Labor</span>
                          <span className="font-mono text-ink">₹{pricingResult.breakdown.labor.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Packing</span>
                          <span className="font-mono text-ink">₹{pricingResult.breakdown.packaging.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Margin ({pricingResult.marginPct}%)</span>
                          <span className="font-mono text-brand font-semibold">₹{pricingResult.breakdown.fairMargin.toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      {/* Comparable Lookup */}
                      <div className="pt-3 border-t border-hairline space-y-2">
                        <p className="text-[11px] font-semibold text-ink-muted">
                          Comparable items (Simulated seed dataset)
                        </p>
                        <div className="space-y-1.5">
                          {pricingResult.comparables.map((cmp) => (
                            <div
                              key={cmp.id}
                              className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white"
                            >
                              <span className="truncate pr-2 text-ink">
                                {cmp.title} · <span className="text-ink-muted">{cmp.origin}</span>
                              </span>
                              <span className="font-mono tabular-nums text-ink shrink-0">
                                ₹{cmp.price.toLocaleString("en-IN")}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setFinalPrice(pricingResult.suggestedPrice)}
                        className="w-full min-h-[42px] rounded-lg border border-brand text-brand text-xs font-semibold hover:bg-brand/5 cursor-pointer"
                      >
                        {w.acceptSuggested}
                      </button>
                    </>
                  ) : (
                    <div className="py-8 text-center space-y-2">
                      <p className="text-sm font-medium text-ink">Base cost floor: <span className="font-mono tabular-nums">₹{(rawMaterialCost + laborHours * hourlyRate + packagingCost).toLocaleString("en-IN")}</span></p>
                      <p className="text-xs text-ink-muted">Tap &ldquo;{w.calculatePrice}&rdquo; to compare against our simulated craft dataset and hear a plain-language recommendation.</p>
                    </div>
                  )}
                </div>

                {/* Artisan always stays in control */}
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold text-ink">{w.yourFinalPrice}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-lg text-ink-muted">₹</span>
                    <input
                      type="number"
                      min={50}
                      value={finalPrice}
                      onChange={(e) => setFinalPrice(Math.max(0, Number(e.target.value)))}
                      className="flex-1 min-h-[48px] px-3 rounded-xl border border-hairline font-mono text-xl font-semibold text-ink tabular-nums"
                    />
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* STEP 4: CONFIRM & PUBLISH */}
          {step === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5">
                <div className="rounded-2xl overflow-hidden border border-hairline bg-panel">
                  <img
                    src={enhancedImageUrl || rawImageUrl}
                    alt={titleEn || "Craft preview"}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <div className="p-4 bg-white space-y-1">
                    <p className="text-xs text-ink-muted">
                      {t.categories[category]} · {artisan.cluster}
                    </p>
                    <p className="text-base font-semibold text-ink leading-snug">
                      {titleEn || `Handcrafted ${t.categories[category]} Piece`}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {titleHi || titleEn || `हस्तनिर्मित ${TRANSLATIONS.hi.categories[category]}`}
                    </p>
                    <p className="font-mono text-lg font-semibold text-brand tabular-nums pt-2">
                      ₹{finalPrice.toLocaleString("en-IN")}
                      <span className="text-xs font-sans font-normal text-ink-muted ml-2">
                        MOQ {moq} · Stock {stock}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink-muted">{w.stockQty}</span>
                    <input
                      type="number"
                      min={1}
                      value={stock}
                      onChange={(e) => setStock(Math.max(1, Number(e.target.value)))}
                      className="w-full min-h-[48px] px-3 rounded-xl border border-hairline font-mono text-lg tabular-nums"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink-muted">{w.moqQty}</span>
                    <input
                      type="number"
                      min={1}
                      value={moq}
                      onChange={(e) => setMoq(Math.max(1, Number(e.target.value)))}
                      className="w-full min-h-[48px] px-3 rounded-xl border border-hairline font-mono text-lg tabular-nums"
                    />
                  </label>
                </div>

                <div className="p-4 rounded-xl bg-panel space-y-2 text-xs text-ink">
                  <p className="font-semibold text-sm">GeM Export Readiness Check</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-ink-muted">
                    <span>HSN: <strong className="font-mono text-ink">{hsnCode}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Studio photo ready</span>
                    <span aria-hidden="true">·</span>
                    <span>Bilingual EN/HI copy</span>
                    <span aria-hidden="true">·</span>
                    <span>{catalog ? "Gemini cataloged" : "Draft ready"}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => handlePublish(offlineMode)}
                    className="flex-1 min-h-[52px] px-6 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {publishing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : offlineMode ? (
                      <WifiOff className="w-4 h-4" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>{offlineMode ? w.saveOffline : w.publishNow}</span>
                  </button>
                  {!offlineMode && (
                    <button
                      type="button"
                      onClick={() => handlePublish(true)}
                      className="min-h-[52px] px-4 rounded-xl border border-hairline text-ink text-sm font-medium hover:bg-panel cursor-pointer"
                    >
                      {w.saveOffline}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 border-t border-hairline bg-white flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={() => (step === 1 ? onClose() : setStep((step - 1) as 1 | 2 | 3 | 4))}
            className="min-h-[44px] px-4 rounded-lg border border-hairline text-sm font-medium text-ink hover:bg-panel flex items-center gap-1.5 cursor-pointer"
          >
            {step === 1 ? <RotateCcw className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{step === 1 ? w.retake : w.back}</span>
          </button>

          {step < 4 && (
            <button
              type="button"
              onClick={() => {
                if (step === 2 && !transcript.trim()) {
                  setTranscript(t.sampleVoiceTranscript);
                }
                setStep((step + 1) as 1 | 2 | 3 | 4);
              }}
              className="min-h-[44px] px-6 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center gap-1.5 cursor-pointer"
            >
              <span>{w.next}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  prefix = "",
  suffix = "",
  quickPicks,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  quickPicks: number[];
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-mono font-semibold text-brand tabular-nums">
          {prefix}
          {value.toLocaleString("en-IN")}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-brand cursor-pointer"
      />
      <div className="flex flex-wrap gap-1.5">
        {quickPicks.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums cursor-pointer transition-colors ${
              value === p
                ? "bg-brand text-white"
                : "bg-panel text-ink-muted hover:text-ink"
            }`}
          >
            {prefix}
            {p.toLocaleString("en-IN")}
            {suffix}
          </button>
        ))}
      </div>
    </div>
  );
}
