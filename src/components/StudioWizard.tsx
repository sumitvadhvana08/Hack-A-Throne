import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Mic,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  SunMedium,
  Upload,
  Wand2,
  WifiOff,
  X,
} from "lucide-react";
import { LANGUAGES } from "../i18n/translations.ts";
import { api, type EnhancedImageVariant, type ImageStyleOption } from "../lib/api.ts";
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
import { SELLER_I18N } from "./seller/sellerI18n.ts";
import "./seller/seller.css";

const BACKDROP_SWATCHES: Array<{ id: BackdropStyle; swatch: string }> = [
  { id: "white", swatch: "#FFFFFF" },
  { id: "stone", swatch: "#EFECE6" },
  { id: "linen", swatch: "#F5EBDD" },
  { id: "ice", swatch: "#E5EFFB" },
];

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

interface StudioWizardProps {
  artisan: Artisan;
  language: LanguageCode;
  offlineMode: boolean;
  geminiConfigured: boolean;
  initialStep?: 1 | 2 | 3 | 4;
  onClose: () => void;
  onPublished: (product: Product) => void;
  onQueuedOffline: (draft: Partial<Product>) => void;
}

export function StudioWizard({
  artisan,
  language,
  offlineMode,
  geminiConfigured,
  initialStep = 1,
  onClose,
  onPublished,
  onQueuedOffline,
}: StudioWizardProps) {
  const s = SELLER_I18N[language];
  const w = s.wizard;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialStep);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Photo Studio State
  const [category, setCategory] = useState<CraftCategory>(artisan.craftFocus);
  const [imageStyle, setImageStyle] = useState<ImageStyleOption>("AUTO");
  const [rawImageUrl, setRawImageUrl] = useState<string>("");
  const [enhancedImageUrl, setEnhancedImageUrl] = useState<string>("");
  const [primaryImageMeta, setPrimaryImageMeta] = useState<EnhancedImageVariant | null>(null);
  const [galleryImages, setGalleryImages] = useState<EnhancedImageVariant[]>([]);
  const [addedLifestyleUrls, setAddedLifestyleUrls] = useState<string[]>([]);
  const [activePreviewVariant, setActivePreviewVariant] = useState<"primary" | number>("primary");
  const [enhanceMethod, setEnhanceMethod] = useState<"gemini_image" | "cloudflare_flux" | "java_cutout" | "java_basic" | null>(null);
  const [sameProductVerified, setSameProductVerified] = useState<boolean>(true);
  const [enhanceWarnings, setEnhanceWarnings] = useState<string[]>([]);
  const [categorySuggestion, setCategorySuggestion] = useState<CraftCategory | null>(null);
  const [handoffEnhanced, setHandoffEnhanced] = useState<boolean>(false);
  const [backdrop, setBackdrop] = useState<BackdropStyle>("white");
  const [format, setFormat] = useState<AspectFormat>("4:3");
  const [enhancing, setEnhancing] = useState(false);
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [enhanceStage, setEnhanceStage] = useState<number>(0);
  const [rateLimitSeconds, setRateLimitSeconds] = useState<number>(0);
  const previewRunIdRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysisOutput | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const compareRef = useRef<HTMLDivElement | null>(null);
  const isDraggingSliderRef = useRef(false);

  // Camera
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [telemetry, setTelemetry] = useState<CameraTelemetry>({
    brightness: 140,
    sharpness: 14,
    centeringOk: true,
    hintKey: "guidanceReady",
  });

  // Step 2: Multilingual Voice Cataloguer State
  const [inputLang, setInputLang] = useState<LanguageCode>(language);
  const [recording, setRecording] = useState(false);
  const [usingWebSpeech, setUsingWebSpeech] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [transcript, setTranscript] = useState<string>("");
  const [transcribing, setTranscribing] = useState(false);
  const [cataloging, setCataloging] = useState(false);
  const [catalog, setCatalog] = useState<(CatalogOutput & { dimensions?: string; technique?: string }) | null>(null);
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descHi, setDescHi] = useState("");
  const [bulletsEn, setBulletsEn] = useState<string[]>([]);
  const [bulletsHi, setBulletsHi] = useState<string[]>([]);
  const [tagsCsv, setTagsCsv] = useState("");
  const [materialsCsv, setMaterialsCsv] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [technique, setTechnique] = useState("");
  const [hsnCode, setHsnCode] = useState("6913");
  const [gemCategory, setGemCategory] = useState("Handicrafts & Artisanal Goods");

  // Step 3: Pricing State
  const [rawMaterialCost, setRawMaterialCost] = useState(350);
  const [laborHours, setLaborHours] = useState(8);
  const [hourlyRate, setHourlyRate] = useState(65);
  const [manufacturingCost, setManufacturingCost] = useState(80);
  const [packagingCost, setPackagingCost] = useState(70);
  const [transportCost, setTransportCost] = useState(50);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingResult, setPricingResult] = useState<
    (PricingResponse & { wholesalePrice?: number; estimatedProfit?: number }) | null
  >(null);
  const [finalPrice, setFinalPrice] = useState(1450);
  const [wholesalePrice, setWholesalePrice] = useState(1300);

  // Step 4: Publish State
  const [stock, setStock] = useState(15);
  const [moq, setMoq] = useState(5);
  const [productionDays, setProductionDays] = useState(10);
  const [publishing, setPublishing] = useState(false);

  // Handoff from StandaloneStudio
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("kalasetu_studio_handoff");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          originalUrl?: string;
          enhancedUrl?: string;
          category?: CraftCategory;
        };
        if (parsed.originalUrl) setRawImageUrl(parsed.originalUrl);
        if (parsed.enhancedUrl) {
          setEnhancedImageUrl(parsed.enhancedUrl);
          setHandoffEnhanced(true);
        }
        if (parsed.category) setCategory(parsed.category);
        window.sessionStorage.removeItem("kalasetu_studio_handoff");
      }
    } catch {
      // ignore invalid session handoff
    }
  }, []);

  useEffect(() => {
    setInputLang(language);
  }, [language]);

  // Progress sequence timer while AI enhancement runs
  useEffect(() => {
    if (!isAiRunning) {
      setEnhanceStage(0);
      return;
    }
    setEnhanceStage(0);
    const id = window.setInterval(() => {
      setEnhanceStage((prev) => (prev < 3 ? prev + 1 : 3));
    }, 2600);
    return () => window.clearInterval(id);
  }, [isAiRunning]);

  // Countdown timer for HTTP 429 rate limits
  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const id = window.setTimeout(() => {
      setRateLimitSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [rateLimitSeconds]);

  function resetAfterImageState() {
    previewRunIdRef.current += 1;
    setEnhancedImageUrl("");
    setPrimaryImageMeta(null);
    setGalleryImages([]);
    setAddedLifestyleUrls([]);
    setActivePreviewVariant("primary");
    setEnhanceMethod(null);
    setSameProductVerified(true);
    setEnhanceWarnings([]);
    setCategorySuggestion(null);
    setHandoffEnhanced(false);
    setCompareMode(false);
    setImageAnalysis(null);
    setErrorMsg(null);
  }

  function mapDetectedCategory(raw?: string): CraftCategory | null {
    if (!raw) return null;
    const v = raw.trim().toLowerCase();
    if (v === "textile" || v === "pottery" || v === "metalwork" || v === "wood" || v === "jewelry") {
      return v;
    }
    return null;
  }

  // Apply live on-device studio background and crop ratio preview
  async function applyStudioPreview(
    nextBackdrop: BackdropStyle,
    nextFormat: AspectFormat,
    nextCategory: CraftCategory = category
  ) {
    if (!rawImageUrl) return;
    const runId = ++previewRunIdRef.current;
    setErrorMsg(null);
    setEnhancing(true);
    try {
      const out = await enhanceProductImage(rawImageUrl, {
        backdrop: nextBackdrop,
        format: nextFormat,
        category: nextCategory,
        outputSize: 960,
        sharpnessOffset: 6,
        removeBackground: true,
      });
      if (runId !== previewRunIdRef.current) return;
      setEnhancedImageUrl(out);
      setPrimaryImageMeta(null);
      setGalleryImages([]);
      setAddedLifestyleUrls([]);
      setActivePreviewVariant("primary");
      setEnhanceMethod(null);
      setSameProductVerified(true);
      setEnhanceWarnings([]);
      setCompareMode(false);
    } catch {
      if (runId !== previewRunIdRef.current) return;
      setErrorMsg("Could not apply background or crop ratio to this image.");
    } finally {
      if (runId === previewRunIdRef.current) setEnhancing(false);
    }
  }

  // Real backend AI enhancement trigger (single call to POST /api/ai/enhance-image)
  async function handleEnhanceWithAI() {
    if (!rawImageUrl || rateLimitSeconds > 0) return;
    const runId = ++previewRunIdRef.current;
    setErrorMsg(null);
    setEnhanceWarnings([]);
    setEnhancing(true);
    setIsAiRunning(true);
    setHandoffEnhanced(false);
    try {
      if (offlineMode) {
        const out = await enhanceProductImage(rawImageUrl, {
          backdrop,
          format,
          category,
          outputSize: 960,
          sharpnessOffset: 6,
        });
        if (runId !== previewRunIdRef.current) return;
        setEnhancedImageUrl(out);
        setPrimaryImageMeta({
          url: out,
          method: "java_basic",
          style: "STUDIO",
          aiGeneratedScene: false,
          imageOrigin: "java_basic",
        });
        setGalleryImages([]);
        setAddedLifestyleUrls([]);
        setActivePreviewVariant("primary");
        setEnhanceMethod("java_basic");
        setCompareMode(false);
        setErrorMsg("Offline mode — local basic enhancement applied.");
        return;
      }

      const res = await api.enhanceImage({
        image: rawImageUrl,
        backdrop,
        aspectRatio: format === "4:3" || format === "4:5" ? format : "1:1",
        outputSize: 1600,
        imageStyle,
        categoryHint: category,
      });
      if (runId !== previewRunIdRef.current) return;

      const primary = res.primaryImage;
      setEnhancedImageUrl(primary.url || res.enhancedImageUrl);
      setPrimaryImageMeta(primary);
      setGalleryImages(res.galleryImages || []);
      setAddedLifestyleUrls([]);
      setActivePreviewVariant("primary");
      setEnhanceMethod(res.method || "java_basic");
      setSameProductVerified(res.sameProductVerified ?? true);
      setEnhanceWarnings(res.warnings || []);

      const detectedCat = mapDetectedCategory(res.detectedProduct?.category);
      if (res.warnings?.includes("CATEGORY_MISMATCH") && detectedCat && detectedCat !== category) {
        setCategorySuggestion(detectedCat);
      } else if (detectedCat && detectedCat !== category) {
        setCategorySuggestion(detectedCat);
      } else {
        setCategorySuggestion(null);
      }

      setCompareMode(false);
      if (res.sameProductVerified === false) {
        setErrorMsg(w.aiSceneSellerWarning);
      } else if (res.method === "java_basic") {
        setErrorMsg(res.notes?.[0] || "Basic enhancement applied.");
      } else {
        setErrorMsg(null);
      }
    } catch (err) {
      if (runId !== previewRunIdRef.current) return;
      const typedErr = err as Error & { status?: number; retryAfterSeconds?: number };
      if (typedErr?.status === 429) {
        const waitSec = typedErr.retryAfterSeconds && typedErr.retryAfterSeconds > 0
          ? typedErr.retryAfterSeconds
          : 60;
        setRateLimitSeconds(waitSec);
        setErrorMsg(null);
      } else {
        setErrorMsg(err instanceof Error ? err.message : "Could not enhance image. Please try again.");
      }
    } finally {
      if (runId === previewRunIdRef.current) {
        setEnhancing(false);
        setIsAiRunning(false);
      }
    }
  }

  useEffect(() => {
    if (!cameraOpen || !videoRef.current) return;
    const id = window.setInterval(() => {
      if (videoRef.current) setTelemetry(inspectVideoFrame(videoRef.current));
    }, 650);
    return () => window.clearInterval(id);
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      stopCamera();
      stopAllRecording();
    };
  }, []);

  // Before/After draggable slider listeners
  useEffect(() => {
    const onMove = (clientX: number) => {
      if (!isDraggingSliderRef.current || !compareRef.current) return;
      const rect = compareRef.current.getBoundingClientRect();
      const pct = Math.min(Math.max(((clientX - rect.left) / rect.width) * 100, 0), 100);
      setSliderPos(pct);
    };
    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0].clientX);
    };
    const stop = () => {
      isDraggingSliderRef.current = false;
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchend", stop);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchend", stop);
    };
  }, []);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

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
    setUsingWebSpeech(false);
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
          videoRef.current.play().catch(() => { });
        }
      }, 60);
    } catch {
      setErrorMsg(w.cameraBlocked);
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
    resetAfterImageState();
    setRawImageUrl(canvas.toDataURL("image/jpeg", 0.88));
    stopCamera();
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resetAfterImageState();
        setRawImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyzePhoto() {
    setErrorMsg(null);
    if (offlineMode || !geminiConfigured) {
      setErrorMsg(s.studio.apiUnavailableNote);
      return;
    }
    setAnalyzingImage(true);
    try {
      const { analysis } = await api.analyzeImage({
        imageBase64: enhancedImageUrl || rawImageUrl,
        categoryHint: category,
        language,
      });
      setImageAnalysis(analysis);
      setHandoffEnhanced(false);
      setBackdrop(analysis.recommendedBackdrop);
      setCategory(analysis.detectedCraft);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setAnalyzingImage(false);
    }
  }

  async function toggleRecording() {
    setErrorMsg(null);
    if (recording) {
      stopAllRecording();
      return;
    }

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
          setTranscript(`${baseText ? `${baseText} ` : ""}${finalChunk}${interimChunk}`.trim());
        };
        rec.onerror = (ev) => {
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setErrorMsg(w.micBlocked);
          }
          setRecording(false);
          setUsingWebSpeech(false);
        };
        rec.onend = () => {
          setRecording(false);
          setUsingWebSpeech(false);
        };
        recognitionRef.current = rec;
        rec.start();
        setRecording(true);
        setUsingWebSpeech(true);
        return;
      } catch {
        // Fall through to MediaRecorder
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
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
          if (offlineMode || !geminiConfigured) {
            setErrorMsg(w.speechFallbackHint);
            return;
          }
          setTranscribing(true);
          try {
            const { transcript: text } = await api.transcribeAudio({
              audioBase64: reader.result,
              mimeType,
              languageHint: inputLang,
            });
            setTranscript((prev) => `${prev ? `${prev} ` : ""}${text}`.trim());
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setUsingWebSpeech(false);
    } catch {
      setErrorMsg(w.micBlocked);
    }
  }

  async function handleGenerateCatalog() {
    setErrorMsg(null);
    const activeTranscript = transcript.trim();
    if (!activeTranscript) {
      setErrorMsg(w.transcriptPlaceholder);
      return;
    }

    if (offlineMode || !geminiConfigured) {
      const words = activeTranscript
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((word) => word.length > 3);
      const uniqueTags = Array.from(new Set([category, ...words.slice(0, 4)])).slice(0, 6);
      const shortSnippet = activeTranscript.split(/[.,।]/)[0].trim().slice(0, 60);
      setTitleEn(shortSnippet || `${s.categories[category]} Item`);
      setTitleHi(
        inputLang === "hi"
          ? shortSnippet
          : `${SELLER_I18N.hi.categories[category]} (${shortSnippet.slice(0, 28)})`
      );
      setDescEn(activeTranscript);
      setDescHi(activeTranscript);
      setTagsCsv(uniqueTags.join(", "));
      setMaterialsCsv(category);
      setBulletsEn([]);
      setBulletsHi([]);
      setErrorMsg(`${s.common.aiNotConfigured}: ${w.honestyNote}`);
      return;
    }

    setCataloging(true);
    try {
      const { catalog: out } = await api.generateCatalog({
        transcript: activeTranscript,
        sourceLanguage: inputLang,
        imageBase64: enhancedImageUrl.startsWith("data:") ? enhancedImageUrl : undefined,
      });
      setCatalog(out);
      setTitleEn(out.titleEn);
      setTitleHi(out.titleHi);
      setDescEn(out.descriptionEn);
      setDescHi(out.descriptionHi);
      setBulletsEn(out.bulletsEn || []);
      setBulletsHi(out.bulletsHi || []);
      setTagsCsv((out.tags || []).join(", "));
      setMaterialsCsv((out.materials || []).join(", "));
      if (out.dimensions) setDimensions(out.dimensions);
      if (out.technique) setTechnique(out.technique);
      setCategory(out.category);
      setHsnCode(out.hsnCode);
      setGemCategory(out.gemCategory);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setCataloging(false);
    }
  }

  async function handleSuggestPrice() {
    setErrorMsg(null);
    setPricingLoading(true);
    try {
      const mats = materialsCsv
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);
      const { pricing } = await api.suggestPrice({
        title: titleEn || `${category} craft`,
        description: descEn || transcript,
        category,
        materials: mats.length ? mats : [category],
        rawMaterialCost,
        laborHours,
        hourlyLaborRate: hourlyRate,
        manufacturingCost,
        packagingCost,
        transportCost,
        moq,
        language,
      });
      setPricingResult(pricing);
      setFinalPrice(pricing.suggestedPrice);
      setWholesalePrice(pricing.wholesalePrice ?? Math.round((pricing.suggestedPrice * 0.9) / 10) * 10);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setPricingLoading(false);
    }
  }

  async function handleSave(publish: boolean) {
    setErrorMsg(null);
    const cleanTitleEn = titleEn.trim() || transcript.trim().slice(0, 60);
    if (!cleanTitleEn) {
      setErrorMsg(s.products.validationTitleRequired);
      setStep(2);
      return;
    }
    if (finalPrice <= 0) {
      setErrorMsg(s.products.validationPricePositive);
      setStep(3);
      return;
    }

    const tags = tagsCsv.split(",").map((x) => x.trim()).filter(Boolean);
    const materials = materialsCsv.split(",").map((x) => x.trim()).filter(Boolean);

    const payload: Partial<Product> = {
      artisanId: artisan.id,
      category,
      imageUrl: enhancedImageUrl || rawImageUrl,
      originalImageUrl: rawImageUrl,
      titleEn: cleanTitleEn,
      titleHi: titleHi.trim() || cleanTitleEn,
      descriptionEn: descEn.trim() || transcript.trim(),
      descriptionHi: descHi.trim() || descEn.trim() || transcript.trim(),
      bulletsEn,
      bulletsHi: bulletsHi.length ? bulletsHi : bulletsEn,
      tags: tags.length ? tags : [category],
      materials: materials.length ? materials : [],
      dimensions: dimensions.trim(),
      productionDays,
      hsnCode,
      gemCategory,
      rawMaterialCost,
      laborHours,
      hourlyLaborRate: hourlyRate,
      manufacturingCost,
      packagingCost,
      transportCost,
      suggestedPrice: pricingResult?.suggestedPrice || finalPrice,
      priceRangeMin: pricingResult?.fairRangeMin || Math.round(finalPrice * 0.9),
      priceRangeMax: pricingResult?.fairRangeMax || Math.round(finalPrice * 1.15),
      price: Math.round(finalPrice),
      wholesalePrice: Math.round(wholesalePrice || finalPrice * 0.9),
      moq,
      stock,
      published: publish,
      dataOrigin: catalog ? "live_gemini" : "simulated_seed",
      voiceTranscript: transcript,
      sourceLanguage: inputLang,
      pricingReason: pricingResult?.reasonText,
    };

    if (offlineMode) {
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
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setPublishing(false);
    }
  }

  const baseCost =
    rawMaterialCost +
    Math.round(laborHours * hourlyRate) +
    manufacturingCost +
    packagingCost +
    transportCost;

  const stepTabs: Array<{ id: 1 | 2 | 3 | 4; label: string }> = [
    { id: 1, label: w.steps.photo },
    { id: 2, label: w.steps.voice },
    { id: 3, label: w.steps.price },
    { id: 4, label: w.steps.publish },
  ];

  const hasSpeechApi = Boolean(getSpeechRecognitionCtor());

  return (
    <div className="seller-modal fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Consistent fixed height across all 4 tabs */}
      <div className="seller-modal-surface w-full sm:max-w-5xl h-[92vh] sm:h-[86vh] sm:max-h-[760px] sm:rounded-[28px] rounded-t-[28px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b seller-divider flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="seller-display text-lg sm:text-xl seller-heading truncate">{w.title}</h2>
            <p className="text-xs seller-muted truncate">
              {artisan.businessName || artisan.name} · {artisan.cluster}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              stopAllRecording();
              onClose();
            }}
            aria-label={w.close}
            className="seller-btn-secondary min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Bar */}
        <div className="px-4 sm:px-5 py-3 border-b seller-divider grid grid-cols-4 gap-2 shrink-0">
          {stepTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStep(tab.id)}
              className={`min-h-[40px] px-2 rounded-full text-[11px] sm:text-xs font-semibold truncate cursor-pointer transition-colors ${step === tab.id
                ? "seller-nav-item-active"
                : step > tab.id
                  ? "seller-badge-success justify-center"
                  : "seller-btn-secondary"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body (scrolls internally so outer modal height never changes between steps) */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="seller-alert-warn rounded-2xl p-3.5 text-xs flex items-start justify-between gap-3">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="underline font-semibold shrink-0 cursor-pointer">
                {s.common.dismiss}
              </button>
            </div>
          )}

          {offlineMode && (
            <div className="seller-alert-info rounded-2xl p-3 text-xs flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{w.speechFallbackHint}</span>
            </div>
          )}

          {/* STEP 1: STRUCTURED PHOTO STUDIO (original seller theme + top-right Compare button) */}
          {step === 1 && (() => {
            const activeGalleryItem =
              typeof activePreviewVariant === "number" ? galleryImages[activePreviewVariant] || null : null;
            const displayedAfterUrl = activeGalleryItem ? activeGalleryItem.url : enhancedImageUrl;
            const displayedMeta = activeGalleryItem || primaryImageMeta;
            const activeBadgeLabel = (() => {
              if (displayedMeta?.imageOrigin === "ai_generated_scene") {
                return displayedMeta.style === "LIFESTYLE" ? w.badgeAiScene : w.badgeAiStudio;
              }
              if (displayedMeta?.imageOrigin === "ai_cutout" || enhanceMethod === "java_cutout") {
                return w.badgeAiCutout;
              }
              if (enhanceMethod === "gemini_image" || enhanceMethod === "cloudflare_flux") {
                return imageStyle === "LIFESTYLE" ? w.badgeAiScene : w.badgeAiStudio;
              }
              return w.badgeBasic;
            })();
            const isAiSceneResult =
              displayedMeta?.aiGeneratedScene === true ||
              displayedMeta?.imageOrigin === "ai_generated_scene";
            const progressSteps = [
              w.progressUnderstanding,
              w.progressSettingUp,
              w.progressTaking,
              w.progressChecking,
            ];
            return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Preview Panel */}
              <div className="lg:col-span-7 space-y-4">
                <div className="seller-card-sub p-3.5 space-y-3">
                  {/* Top Bar: Label + Status Badge + Top-Right Compare Button */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold seller-heading">Product Preview</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${enhancing
                          ? "seller-badge-info"
                          : displayedAfterUrl
                            ? "bg-[#c6f03a] text-[#0c1a3d]"
                            : "seller-badge-neutral"
                          }`}
                      >
                        {enhancing ? progressSteps[enhanceStage] : displayedAfterUrl ? w.after : w.before}
                      </span>
                    </div>

                    {!cameraOpen && (
                      <button
                        type="button"
                        disabled={!displayedAfterUrl || enhancing}
                        onClick={() => {
                          setCompareMode((v) => !v);
                          setSliderPos(50);
                        }}
                        className={`h-8 px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${compareMode ? "seller-nav-item-active" : "seller-btn-secondary"
                          }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{compareMode ? "Hide Compare" : "Compare"}</span>
                      </button>
                    )}
                  </div>

                  {cameraOpen ? (
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3]">
                      <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <div className="w-[68%] h-[68%] border-2 border-dashed border-white/80 rounded-xl" />
                      </div>
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 bg-black/70 text-white px-3 py-2 rounded-xl text-xs">
                        <span>{w[telemetry.hintKey]}</span>
                        <span className="font-mono tabular-nums">L {telemetry.brightness}</span>
                      </div>
                      <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={captureFromCamera}
                          className="seller-btn-primary min-h-[44px] px-5 rounded-full text-sm flex items-center gap-2 cursor-pointer"
                        >
                          <Camera className="w-4 h-4" />
                          {w.capturePhoto}
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-sm cursor-pointer"
                        >
                          {s.common.cancel}
                        </button>
                      </div>
                    </div>
                  ) : compareMode && displayedAfterUrl ? (
                    <div
                      ref={compareRef}
                      className={`relative rounded-2xl overflow-hidden border seller-divider seller-checker-bg mx-auto max-h-[420px] select-none ${format === "1:1" ? "aspect-square" : format === "4:5" ? "aspect-[4/5]" : "aspect-[4/3]"}`}
                      onMouseDown={() => {
                        isDraggingSliderRef.current = true;
                      }}
                      onTouchStart={() => {
                        isDraggingSliderRef.current = true;
                      }}
                    >
                      <img
                        src={displayedAfterUrl}
                        alt={w.after}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                      <img
                        src={rawImageUrl}
                        alt={w.before}
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                      />
                      <div
                        className="absolute inset-y-0 w-0.5 bg-[#0c1a3d] cursor-ew-resize"
                        style={{ left: `${sliderPos}%` }}
                      >
                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-8 rounded-full bg-[#c6f03a] border-2 border-[#0c1a3d] text-[#0c1a3d] grid place-items-center shadow-sm">
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0c1a3d]/85 text-white">
                        {w.before}
                      </span>
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#c6f03a] text-[#0c1a3d]">
                        {w.after}
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`relative rounded-2xl overflow-hidden border seller-divider seller-checker-bg mx-auto max-h-[420px] flex items-center justify-center ${format === "1:1" ? "aspect-square" : format === "4:5" ? "aspect-[4/5]" : "aspect-[4/3]"}`}
                    >
                      {(displayedAfterUrl || rawImageUrl) ? (
                        <img
                          src={displayedAfterUrl || rawImageUrl}
                          alt={displayedAfterUrl ? w.after : w.before}
                          className={`w-full h-full object-contain transition-opacity ${enhancing ? "opacity-35" : "opacity-100"}`}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-2 p-6 text-center seller-muted">
                          <Camera className="w-8 h-8 opacity-50" />
                          <p className="text-xs font-medium">{s.studio.noImageYet}</p>
                        </div>
                      )}
                      {enhancing && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0c1a3d]/70 backdrop-blur-[3px] p-6 text-white">
                          <Loader2 className="w-8 h-8 animate-spin text-[#c6f03a]" />
                          {isAiRunning ? (
                            <ul className="space-y-1.5 text-xs font-semibold">
                              {progressSteps.map((label, idx) => (
                                <li
                                  key={label}
                                  className={`flex items-center gap-2 transition-opacity ${
                                    idx === enhanceStage
                                      ? "opacity-100 text-[#c6f03a]"
                                      : idx < enhanceStage
                                        ? "opacity-85 text-white"
                                        : "opacity-40 text-white"
                                  }`}
                                >
                                  {idx < enhanceStage ? (
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <span className="size-2 rounded-full bg-current shrink-0 mx-[3px]" />
                                  )}
                                  <span>{label}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-xs font-bold">Applying studio edits...</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Honest AI Scene Caption */}
                  {displayedAfterUrl && isAiSceneResult && !enhancing && (
                    <p className="text-[11px] font-medium seller-muted text-center">
                      {displayedMeta?.style === "LIFESTYLE"
                        ? `${w.lifestyleCaption}. ${w.aiSceneSellerWarning}`
                        : w.aiSceneSellerWarning}
                    </p>
                  )}

                  {/* Primary + Lifestyle Gallery Thumbnails */}
                  {enhancedImageUrl && galleryImages.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setActivePreviewVariant("primary")}
                        className={`rounded-xl border p-1.5 text-left transition-colors cursor-pointer ${
                          activePreviewVariant === "primary"
                            ? "border-[#0c1a3d] bg-[#c6f03a]/20"
                            : "seller-divider bg-pb-paper hover:bg-pb-mist"
                        }`}
                      >
                        <img
                          src={enhancedImageUrl}
                          alt={w.primaryThumbLabel}
                          className="w-full aspect-square object-cover rounded-lg"
                        />
                        <p className="mt-1 text-[10px] font-bold seller-heading truncate">
                          {w.primaryThumbLabel}
                        </p>
                      </button>

                      {galleryImages.map((img, idx) => {
                        const isAdded = addedLifestyleUrls.includes(img.url);
                        return (
                          <div
                            key={img.url}
                            className={`rounded-xl border p-1.5 space-y-1.5 transition-colors ${
                              activePreviewVariant === idx
                                ? "border-[#0c1a3d] bg-[#c6f03a]/20"
                                : "seller-divider bg-pb-paper"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setActivePreviewVariant(idx)}
                              className="w-full text-left cursor-pointer"
                            >
                              <img
                                src={img.url}
                                alt={w.lifestyleThumbLabel}
                                className="w-full aspect-square object-cover rounded-lg"
                              />
                              <p className="mt-1 text-[10px] font-bold seller-heading truncate">
                                {w.lifestyleThumbLabel}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setAddedLifestyleUrls((prev) =>
                                  prev.includes(img.url)
                                    ? prev.filter((u) => u !== img.url)
                                    : [...prev, img.url]
                                )
                              }
                              className={`w-full min-h-[28px] rounded-full px-2 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                                isAdded ? "bg-[#0c1a3d] text-[#c6f03a]" : "seller-btn-secondary"
                              }`}
                            >
                              {isAdded && <Check className="w-3 h-3" />}
                              <span>{isAdded ? w.addedToGallery : w.addToGallery}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Controls Panel */}
              <div className="lg:col-span-5 seller-card-sub p-4 space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="seller-btn-ink min-h-[44px] px-3 rounded-full text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span className="truncate">{w.openCamera}</span>
                  </button>
                  <label className="seller-btn-secondary min-h-[44px] px-3 rounded-full text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate">{w.uploadPhoto}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Three Big Style Selector Cards (EN/HI/GU) */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold seller-muted">{w.styleTitle}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: "STUDIO" as ImageStyleOption,
                          label: w.styleStudio,
                          sub: w.styleStudioSub,
                          icon: <Camera className="w-4 h-4" />,
                        },
                        {
                          id: "LIFESTYLE" as ImageStyleOption,
                          label: w.styleLifestyle,
                          sub: w.styleLifestyleSub,
                          icon: <SunMedium className="w-4 h-4" />,
                        },
                        {
                          id: "AUTO" as ImageStyleOption,
                          label: w.styleAuto,
                          sub: w.styleAutoSub,
                          icon: <Wand2 className="w-4 h-4" />,
                        },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setImageStyle(opt.id)}
                        className={`rounded-2xl p-2.5 text-left flex flex-col gap-1 border transition-all cursor-pointer ${
                          imageStyle === opt.id
                            ? "seller-nav-item-active border-transparent shadow-xs"
                            : "seller-btn-secondary"
                        }`}
                      >
                        <span className="opacity-90">{opt.icon}</span>
                        <span className="text-[11px] font-bold leading-tight">{opt.label}</span>
                        <span className="text-[9.5px] opacity-75 leading-snug">{opt.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Prominent AI Image Enhancement Button */}
                <button
                  type="button"
                  disabled={enhancing || !rawImageUrl || rateLimitSeconds > 0}
                  onClick={handleEnhanceWithAI}
                  className="seller-btn-primary w-full min-h-[48px] px-4 rounded-full text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {enhancing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{progressSteps[enhanceStage]}...</span>
                    </>
                  ) : rateLimitSeconds > 0 ? (
                    <span>{w.tryAgain} ({rateLimitSeconds}s)</span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{w.enhanceBtnLabel}</span>
                    </>
                  )}
                </button>

                {rateLimitSeconds > 0 && (
                  <div className="seller-alert-warn rounded-xl px-3 py-2 text-xs font-medium">
                    {w.rateLimitCountdown.replace("{{seconds}}", String(rateLimitSeconds))}
                  </div>
                )}

                {enhanceMethod && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pb-border bg-pb-paper px-3 py-2 text-xs">
                    <span className="font-semibold text-pb-ink">
                      {activeBadgeLabel}
                      {!sameProductVerified ? ` • ${w.checkSimilarity}` : ""}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={enhancing || rateLimitSeconds > 0}
                        onClick={handleEnhanceWithAI}
                        className="font-semibold text-pb-ink underline hover:opacity-75 cursor-pointer disabled:opacity-45"
                      >
                        {w.tryAgain}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetAfterImageState();
                        }}
                        className="font-semibold text-pb-ink-muted underline hover:text-pb-ink cursor-pointer"
                      >
                        {w.useOriginal}
                      </button>
                    </div>
                  </div>
                )}

                {enhanceWarnings.includes("LOW_CONFIDENCE") && (
                  <div className="seller-alert-warn rounded-xl px-3 py-2 text-xs">
                    {w.warnLowConfidence}
                  </div>
                )}
                {enhanceWarnings.includes("LIFESTYLE_REJECTED_USING_STUDIO") && (
                  <div className="seller-alert-info rounded-xl px-3 py-2 text-xs">
                    {w.warnLifestyleRejected}
                  </div>
                )}
                {enhanceWarnings.includes("AI_REJECTED_USING_CUTOUT") && (
                  <div className="seller-alert-info rounded-xl px-3 py-2 text-xs">
                    {w.warnAiRejectedCutout}
                  </div>
                )}

                {categorySuggestion && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <span>
                      {w.categoryMismatchPrompt.replace("{{category}}", s.categories[categorySuggestion])}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(categorySuggestion);
                        setCategorySuggestion(null);
                      }}
                      className="rounded-full bg-amber-900 px-3 py-1 font-semibold text-white cursor-pointer"
                    >
                      {w.switchBtn}
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold seller-muted">{s.studio.bgTitle}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: "white", label: w.backdropWhite },
                        { id: "stone", label: w.backdropStone },
                        { id: "linen", label: w.backdropLinen },
                        { id: "ice", label: w.backdropIce },
                      ] as const
                    ).map((opt) => {
                      const sw = BACKDROP_SWATCHES.find((b) => b.id === opt.id)?.swatch || "#FFFFFF";
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setHandoffEnhanced(false);
                            setBackdrop(opt.id);
                            void applyStudioPreview(opt.id, format, category);
                          }}
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${backdrop === opt.id ? "seller-nav-item-active" : "seller-btn-secondary"
                            }`}
                        >
                          <span
                            className="size-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: sw }}
                          />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold seller-muted">{s.studio.cropRatio}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(["1:1", "4:3", "4:5"] as AspectFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => {
                          setHandoffEnhanced(false);
                          setFormat(fmt);
                          void applyStudioPreview(backdrop, fmt, category);
                        }}
                        className={`min-h-[40px] rounded-xl text-xs font-mono font-semibold cursor-pointer ${format === fmt ? "seller-nav-item-active" : "seller-btn-secondary"
                          }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold seller-muted">{s.profile.craftSpecialisation}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(s.categories) as CraftCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setHandoffEnhanced(false);
                          setCategory(cat);
                        }}
                        className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold text-left truncate cursor-pointer ${category === cat ? "seller-nav-item-active" : "seller-btn-secondary"
                          }`}
                      >
                        {s.categories[cat]}
                      </button>
                    ))}
                  </div>
                </div>

                {enhancedImageUrl && (
                  <button
                    type="button"
                    onClick={() => resetAfterImageState()}
                    className="seller-btn-secondary w-full min-h-[38px] rounded-full text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{w.useOriginal}</span>
                  </button>
                )}

                {imageAnalysis && (
                  <div className="seller-alert-info rounded-2xl p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="seller-badge seller-badge-info capitalize">
                        {imageAnalysis.qualityScoreLabel.replace("_", " ")}
                      </span>
                      <VoiceButton text={imageAnalysis.spokenTip} language={language} offline={offlineMode} compact label={s.common.listen} />
                    </div>
                    <p className="seller-heading leading-relaxed">{imageAnalysis.spokenTip}</p>
                  </div>
                )}
              </div>
            </div>
            );
          })()}

          {/* STEP 2: MULTILINGUAL VOICE CATALOGUER (unchanged original design) */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-5 seller-card-sub p-5 space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold seller-muted">{w.voiceLanguageHint}</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {LANGUAGES.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setInputLang(l.code)}
                          className={`min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer ${inputLang === l.code ? "seller-nav-item-active" : "seller-btn-secondary"
                            }`}
                        >
                          {l.nativeLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-3 py-2">
                    <button
                      type="button"
                      onClick={toggleRecording}
                      disabled={transcribing}
                      aria-label={transcribing ? w.transcribing : recording ? w.recordStop : w.recordStart}
                      className={`w-24 h-24 rounded-full font-bold flex items-center justify-center transition-all cursor-pointer shadow-lg ${recording ? "bg-red-600 text-white seller-pulse-ring" : "seller-btn-primary"
                        }`}
                    >
                      {transcribing ? (
                        <Loader2 className="w-8 h-8 animate-spin" />
                      ) : recording ? (
                        <Square className="w-7 h-7 fill-white" />
                      ) : (
                        <Mic className="w-8 h-8" />
                      )}
                    </button>
                    <span className="text-xs font-bold seller-heading">
                      {transcribing ? w.transcribing : recording ? w.recordStop : w.recordStart}
                    </span>
                  </div>

                  {recording && (
                    <p className="text-xs font-semibold text-center" style={{ color: "var(--seller-danger)" }}>
                      {w.recordingNow}
                    </p>
                  )}

                  <p className="text-[11px] seller-muted leading-relaxed">
                    {hasSpeechApi && (!recording || usingWebSpeech) ? w.speechLiveHint : w.speechFallbackHint}
                  </p>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold seller-heading">{w.transcriptLabel}</span>
                    <textarea
                      rows={4}
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                      placeholder={w.transcriptPlaceholder}
                      className="seller-textarea w-full p-3.5 text-sm leading-relaxed"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleGenerateCatalog}
                      disabled={cataloging}
                      className="seller-btn-ink min-h-[46px] px-5 rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {cataloging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      <span>{cataloging ? w.generating : w.generateListing}</span>
                    </button>
                    {transcript && (
                      <VoiceButton text={transcript} language={inputLang} offline={offlineMode} compact label={s.common.listen} />
                    )}
                  </div>

                  <p className="text-[11px] seller-muted">{w.honestyNote}</p>

                  {catalog?.artisanConfirmText && (
                    <div className="seller-alert-success rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
                      <span>{catalog.artisanConfirmText}</span>
                      <VoiceButton text={catalog.artisanConfirmText} language={inputLang} offline={offlineMode} compact label={s.common.listen} />
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t seller-divider space-y-4">
                <p className="text-xs font-semibold seller-muted">{w.editBeforeSave}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.titleEnLabel}</span>
                    <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="seller-input w-full min-h-[42px] px-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.titleHiLabel}</span>
                    <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} className="seller-input w-full min-h-[42px] px-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.descEnLabel}</span>
                    <textarea rows={3} value={descEn} onChange={(e) => setDescEn(e.target.value)} className="seller-textarea w-full p-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.descHiLabel}</span>
                    <textarea rows={3} value={descHi} onChange={(e) => setDescHi(e.target.value)} className="seller-textarea w-full p-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.materialsLabel}</span>
                    <input value={materialsCsv} onChange={(e) => setMaterialsCsv(e.target.value)} className="seller-input w-full min-h-[42px] px-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.tagsLabel}</span>
                    <input value={tagsCsv} onChange={(e) => setTagsCsv(e.target.value)} className="seller-input w-full min-h-[42px] px-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.dimensionsLabel}</span>
                    <input value={dimensions} onChange={(e) => setDimensions(e.target.value)} className="seller-input w-full min-h-[42px] px-3 text-sm" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold seller-muted">{w.techniqueLabel}</span>
                    <input value={technique} onChange={(e) => setTechnique(e.target.value)} className="seller-input w-full min-h-[42px] px-3 text-sm" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-3 text-xs seller-muted">
                  <span>{w.hsnLabel}: <strong className="font-mono seller-heading">{hsnCode}</strong></span>
                  <span>·</span>
                  <span>{w.gemLabel}: <strong className="seller-heading">{gemCategory}</strong></span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FAIR PRICING (unchanged original design) */}
          {step === 3 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <WizardNumField label={w.rawMaterialCost} value={rawMaterialCost} onChange={setRawMaterialCost} />
                  <WizardNumField label={w.laborHours} value={laborHours} onChange={setLaborHours} />
                  <WizardNumField label={w.hourlyRate} value={hourlyRate} onChange={setHourlyRate} />
                  <WizardNumField label={w.manufacturingExpenses} value={manufacturingCost} onChange={setManufacturingCost} />
                  <WizardNumField label={w.packagingCost} value={packagingCost} onChange={setPackagingCost} />
                  <WizardNumField label={w.transportCost} value={transportCost} onChange={setTransportCost} />
                </div>

                <div className="seller-surface-capsule px-5 py-3 flex items-center justify-between">
                  <span className="text-xs font-semibold seller-muted">{s.pricing.totalProductionCost}</span>
                  <span className="font-mono text-xl font-bold seller-heading tabular-nums">
                    ₹{baseCost.toLocaleString("en-IN")}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSuggestPrice}
                  disabled={pricingLoading}
                  className="seller-btn-primary w-full min-h-[48px] rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {pricingLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{w.calculatePrice}</span>
                </button>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="seller-card-sub p-5 space-y-3">
                  {pricingResult ? (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs seller-muted">{w.suggestedPrice}</p>
                          <p className="font-mono text-3xl font-bold seller-heading tabular-nums">
                            ₹{pricingResult.suggestedPrice.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs seller-muted tabular-nums mt-0.5">
                            {w.wholesaleSuggested}: ₹{(pricingResult.wholesalePrice ?? Math.round(pricingResult.suggestedPrice * 0.9)).toLocaleString("en-IN")} · {w.fairRange}: ₹{pricingResult.fairRangeMin.toLocaleString("en-IN")}–₹{pricingResult.fairRangeMax.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <VoiceButton text={pricingResult.reasonText} language={language} offline={offlineMode} compact label={s.common.listen} />
                      </div>
                      <p className="text-xs seller-heading leading-relaxed">{pricingResult.reasonText}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setFinalPrice(pricingResult.suggestedPrice);
                          setWholesalePrice(pricingResult.wholesalePrice ?? Math.round(pricingResult.suggestedPrice * 0.9));
                        }}
                        className="seller-btn-secondary w-full min-h-[40px] rounded-full text-xs cursor-pointer"
                      >
                        {w.acceptSuggested}
                      </button>
                    </>
                  ) : (
                    <p className="text-xs seller-muted leading-relaxed py-6 text-center">{s.pricing.readyDesc}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <WizardNumField label={w.yourFinalPrice} value={finalPrice} min={1} onChange={setFinalPrice} />
                  <WizardNumField label={w.yourWholesalePrice} value={wholesalePrice} min={1} onChange={setWholesalePrice} />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW & SAVE (unchanged original design) */}
          {step === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5">
                <div className="seller-card-sub overflow-hidden">
                  <img src={enhancedImageUrl || rawImageUrl} alt={titleEn || "Product"} className="w-full aspect-[4/3] object-cover" />
                  <div className="p-4 space-y-1.5">
                    <p className="text-xs seller-muted">{s.categories[category]} · {artisan.cluster}</p>
                    <p className="text-base font-bold seller-heading">{titleEn || s.categories[category]}</p>
                    {titleHi && <p className="text-xs seller-muted">{titleHi}</p>}
                    <div className="flex items-baseline gap-2 pt-2">
                      <span className="font-mono text-xl font-bold seller-heading tabular-nums">
                        ₹{finalPrice.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs seller-muted tabular-nums">
                        ({s.products.wholesalePrice}: ₹{wholesalePrice.toLocaleString("en-IN")})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <WizardNumField label={w.stockQty} value={stock} min={0} onChange={setStock} />
                  <WizardNumField label={w.moqQty} value={moq} min={1} onChange={setMoq} />
                  <WizardNumField label={w.productionDays} value={productionDays} min={1} onChange={setProductionDays} />
                </div>

                <div className="seller-card-sub p-4 space-y-1.5 text-xs seller-muted">
                  <p className="font-semibold seller-heading">{s.products.originalVsEnhanced}</p>
                  <p>{w.galleryNoteStep4}</p>
                  <p>{w.hsnLabel}: <strong className="font-mono seller-heading">{hsnCode}</strong> · {s.products.material}: <strong className="seller-heading">{materialsCsv || "—"}</strong></p>
                </div>

                {addedLifestyleUrls.length > 0 && (
                  <div className="seller-card-sub p-3.5 space-y-2">
                    <p className="text-[11px] font-bold seller-heading">{w.lifestyleThumbLabel}</p>
                    <div className="flex flex-wrap gap-2.5">
                      {addedLifestyleUrls.map((url) => (
                        <div key={url} className="w-24 space-y-1">
                          <img
                            src={url}
                            alt={w.lifestyleThumbLabel}
                            className="w-24 h-24 rounded-xl object-cover border seller-divider"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] seller-muted">{w.lifestyleCaption}</p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => handleSave(true)}
                    className="seller-btn-primary flex-1 min-h-[50px] px-6 rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{w.publishNow}</span>
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => handleSave(false)}
                    className="seller-btn-secondary min-h-[50px] px-5 rounded-full text-sm cursor-pointer"
                  >
                    {w.saveDraft}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3.5 border-t seller-divider flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => (step === 1 ? onClose() : setStep((step - 1) as 1 | 2 | 3 | 4))}
            className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 1 ? w.close : w.back}</span>
          </button>

          {step < 4 && (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 1 | 2 | 3 | 4)}
              className="seller-btn-ink min-h-[44px] px-6 rounded-full text-sm flex items-center gap-1.5 cursor-pointer"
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

function WizardNumField({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="space-y-1 block">
      <span className="text-xs font-medium seller-muted block">{label}</span>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
        className="seller-input w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
      />
    </label>
  );
}
