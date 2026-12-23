import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Columns2,
  Download,
  ImagePlus,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { api } from "../../lib/api.ts";
import { enhanceProductImage, exportResizedDownload } from "../../lib/imageProcessor.ts";
import type {
  AspectFormat,
  BackdropStyle,
  CraftCategory,
  ImageAnalysisOutput,
  LanguageCode,
  Product,
} from "../../types/index.ts";
import { VoiceButton } from "../VoiceButton.tsx";
import { SELLER_I18N } from "./sellerI18n.ts";

interface StudioEditState {
  backdrop: BackdropStyle | "original";
  format: AspectFormat;
  removeBackground: boolean;
  brightness: number;
  contrast: number;
  saturation: number;
  sharpness: number;
  rotationDeg: number;
  cropZoom: number;
}

const DEFAULT_EDIT: StudioEditState = {
  backdrop: "white",
  format: "4:3",
  removeBackground: true,
  brightness: 4,
  contrast: 6,
  saturation: 5,
  sharpness: 6,
  rotationDeg: 0,
  cropZoom: 1,
};

const NEUTRAL_EDIT: StudioEditState = {
  backdrop: "original",
  format: "4:3",
  removeBackground: false,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpness: 0,
  rotationDeg: 0,
  cropZoom: 1,
};

interface UploadedPhoto {
  id: string;
  name: string;
  url: string;
}

export function StandaloneStudio({
  products,
  language,
  offlineMode,
  geminiConfigured,
  onProductUpdated,
  onUseForNewListing,
}: {
  products: Product[];
  language: LanguageCode;
  offlineMode: boolean;
  geminiConfigured: boolean;
  onProductUpdated?: (p: Product) => void;
  onUseForNewListing?: (originalUrl: string, enhancedUrl: string, category: CraftCategory) => void;
}) {
  const s = SELLER_I18N[language];
  const st = s.studio;

  const initialSource =
    products[0]?.originalImageUrl ||
    products[0]?.imageUrl ||
    "/src/assets/images/craft_blue_pottery_1797765149344.jpg";

  const [sourceUrl, setSourceUrl] = useState<string>(initialSource);
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedPhoto[]>([]);
  const [category, setCategory] = useState<CraftCategory>(products[0]?.category || "pottery");
  const [targetProductId, setTargetProductId] = useState<string>(products[0]?.id || "");

  // Active applied edits vs draft edits inside "Edit Image" panel
  const [applied, setApplied] = useState<StudioEditState>(DEFAULT_EDIT);
  const [draft, setDraft] = useState<StudioEditState>(DEFAULT_EDIT);
  const [history, setHistory] = useState<StudioEditState[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);

  // Comparison view mode: side-by-side (default per requirements) or slider
  const [compareMode, setCompareMode] = useState<"side" | "slider">("side");
  const [sliderPos, setSliderPos] = useState(50);

  const [enhanced, setEnhanced] = useState<string>("");
  const [processing, setProcessing] = useState(false);
  const [regenTick, setRegenTick] = useState(0);

  // Camera capture
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  // AI Quality feedback & status notices
  const [analysis, setAnalysis] = useState<ImageAnalysisOutput | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [savingToProduct, setSavingToProduct] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);

  const activeParams = editorOpen ? draft : applied;

  // Keep target product synced when products list updates
  useEffect(() => {
    if (!targetProductId && products[0]?.id) {
      setTargetProductId(products[0].id);
    }
  }, [products, targetProductId]);

  // Run deterministic product-preserving enhancement whenever source or edit state changes
  useEffect(() => {
    let alive = true;
    setProcessing(true);
    enhanceProductImage(sourceUrl, {
      backdrop: activeParams.backdrop,
      format: activeParams.format,
      category,
      brightnessOffset: activeParams.brightness,
      contrastOffset: activeParams.contrast,
      saturationOffset: activeParams.saturation,
      sharpnessOffset: activeParams.sharpness,
      rotationDeg: activeParams.rotationDeg,
      cropZoom: activeParams.cropZoom,
      removeBackground: activeParams.removeBackground && activeParams.backdrop !== "original",
      outputSize: 960,
    })
      .then((res) => {
        if (alive) setEnhanced(res);
      })
      .catch(() => {
        if (alive) {
          setEnhanced(sourceUrl);
          setErrorMsg(st.uploadValidation);
        }
      })
      .finally(() => {
        if (alive) setProcessing(false);
      });
    return () => {
      alive = false;
    };
  }, [sourceUrl, activeParams, category, regenTick, st.uploadValidation]);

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
    setSuccessMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 960 } },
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
      setErrorMsg(st.cameraError);
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const photo: UploadedPhoto = {
      id: `cam-${Date.now()}`,
      name: `Camera ${uploadedPhotos.length + 1}`,
      url: dataUrl,
    };
    setUploadedPhotos((prev) => [photo, ...prev]);
    setSourceUrl(dataUrl);
    setAnalysis(null);
    setSuccessMsg(null);
    stopCamera();
  }

  function handleUploadFiles(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null);
    setSuccessMsg(null);
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const valid = files.filter((f) => f.type.startsWith("image/"));
    if (!valid.length) {
      setErrorMsg(st.uploadValidation);
      return;
    }

    valid.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const url = reader.result;
        setUploadedPhotos((prev) => [
          { id: `up-${Date.now()}-${idx}`, name: file.name, url },
          ...prev,
        ]);
        if (idx === 0) {
          setSourceUrl(url);
          setAnalysis(null);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }

  function openEditor() {
    setDraft(applied);
    setEditorOpen(true);
    setSuccessMsg(null);
  }

  function applyEditorChanges() {
    setHistory((prev) => [...prev.slice(-14), applied]);
    setApplied(draft);
    setEditorOpen(false);
    setSuccessMsg(st.editsApplied);
  }

  function cancelEditorChanges() {
    setDraft(applied);
    setEditorOpen(false);
  }

  function handleUndo() {
    if (!history.length) return;
    const prevState = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setApplied(prevState);
    setDraft(prevState);
  }

  function handleResetAll() {
    setHistory((prev) => [...prev.slice(-14), applied]);
    setApplied(NEUTRAL_EDIT);
    setDraft(NEUTRAL_EDIT);
    setSuccessMsg(null);
  }

  function handleRegenerate() {
    setHistory((prev) => [...prev.slice(-14), applied]);
    setApplied(DEFAULT_EDIT);
    setDraft(DEFAULT_EDIT);
    setRegenTick((t) => t + 1);
    setSuccessMsg(null);
  }

  function applyPreset(next: Partial<StudioEditState>) {
    const base = editorOpen ? draft : applied;
    const updated: StudioEditState = { ...base, ...next, removeBackground: next.backdrop !== "original" };
    if (editorOpen) {
      setDraft(updated);
    } else {
      setHistory((prev) => [...prev.slice(-14), applied]);
      setApplied(updated);
      setDraft(updated);
    }
  }

  async function handleAICheck() {
    setErrorMsg(null);
    setStatusNotice(null);
    if (offlineMode) {
      setStatusNotice(st.apiUnavailableNote);
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.enhanceImageCheck({
        imageBase64: enhanced || sourceUrl,
        categoryHint: category,
        language,
      });
      if (res.analysis) {
        setAnalysis(res.analysis);
        setHistory((prev) => [...prev.slice(-14), applied]);
        const nextBackdrop = res.analysis.recommendedBackdrop;
        setApplied((prev) => ({ ...prev, backdrop: nextBackdrop, removeBackground: true }));
        setDraft((prev) => ({ ...prev, backdrop: nextBackdrop, removeBackground: true }));
      } else {
        setStatusNotice(res.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveToProduct() {
    if (!targetProductId || !enhanced) return;
    setSavingToProduct(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const target = products.find((p) => p.id === targetProductId);
      const { product: updated } = await api.updateProduct(targetProductId, {
        imageUrl: enhanced,
        originalImageUrl: target?.originalImageUrl || sourceUrl,
      });
      onProductUpdated?.(updated);
      setSuccessMsg(st.attachSuccess);
      setAttachOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setSavingToProduct(false);
    }
  }

  const presets: Array<{ label: string; backdrop: BackdropStyle | "original"; brightness: number; contrast: number; saturation: number; sharpness: number }> = [
    { label: st.presetCleanWhite, backdrop: "white", brightness: 5, contrast: 8, saturation: 5, sharpness: 8 },
    { label: st.presetWarmLinen, backdrop: "linen", brightness: 3, contrast: 6, saturation: 8, sharpness: 6 },
    { label: st.presetSoftStone, backdrop: "stone", brightness: 2, contrast: 9, saturation: 4, sharpness: 8 },
    { label: st.presetSkyStudio, backdrop: "ice", brightness: 4, contrast: 7, saturation: 6, sharpness: 6 },
  ];

  const bgChoices: Array<{ id: BackdropStyle | "original"; label: string; swatch: string }> = [
    { id: "white", label: st.bgWhite, swatch: "#ffffff" },
    { id: "linen", label: st.bgLinen, swatch: "#f4f0ea" },
    { id: "stone", label: st.bgStone, swatch: "#eef0f3" },
    { id: "ice", label: st.bgIce, swatch: "#eaf3ff" },
    { id: "original", label: st.bgNone, swatch: "transparent" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="seller-badge seller-badge-info">{st.eyebrow}</span>
            <span className={`seller-badge ${geminiConfigured ? "seller-badge-success" : "seller-badge-warn"}`}>
              {geminiConfigured ? s.common.aiActive : s.common.aiNotConfigured}
            </span>
          </div>
          <h1 className="seller-display text-2xl sm:text-3xl seller-heading">{st.title}</h1>
          <p className="text-sm seller-muted leading-relaxed">{st.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={startCamera}
            className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-sm flex items-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>{st.cameraBtn}</span>
          </button>
          <label className="seller-btn-primary min-h-[44px] px-5 rounded-full text-sm flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{st.uploadBtn}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleUploadFiles}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Honest AI engine status banner */}
      <div className={`rounded-2xl px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5 ${geminiConfigured ? "seller-alert-info" : "seller-alert-warn"}`}>
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold">{st.apiNoticeTitle}: </strong>
          {geminiConfigured ? st.apiConfiguredNote : st.apiUnavailableNote}
        </div>
      </div>

      {errorMsg && (
        <div className="seller-alert-danger rounded-2xl px-4 py-3 text-xs flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline font-semibold cursor-pointer">
            {s.common.dismiss}
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="seller-alert-warn rounded-2xl px-4 py-3 text-xs flex items-center justify-between gap-3">
          <span>{statusNotice}</span>
          <button type="button" onClick={() => setStatusNotice(null)} className="underline font-semibold cursor-pointer">
            {s.common.dismiss}
          </button>
        </div>
      )}

      {successMsg && (
        <div className="seller-alert-success rounded-2xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            {successMsg}
          </span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="underline font-semibold cursor-pointer">
            {s.common.dismiss}
          </button>
        </div>
      )}

      {/* Live Camera Capture Overlay */}
      {cameraOpen && (
        <div className="seller-card p-4 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] max-h-[420px] mx-auto">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-[68%] h-[68%] border-2 border-dashed border-white/75 rounded-2xl" />
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={capturePhoto}
              className="seller-btn-primary min-h-[48px] px-6 rounded-full text-sm flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{st.captureBtn}</span>
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="seller-btn-secondary min-h-[48px] px-5 rounded-full text-sm cursor-pointer"
            >
              {st.cancelCamera}
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Preview Area: BEFORE (small) + AFTER (large) side by side, or Slider */}
        <div className="xl:col-span-8 seller-card p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareMode("side")}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  compareMode === "side" ? "seller-nav-item-active" : "seller-btn-secondary"
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>{st.viewSideBySide}</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode("slider")}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  compareMode === "slider" ? "seller-nav-item-active" : "seller-btn-secondary"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{st.viewSlider}</span>
              </button>
            </div>

            <span className="text-[11px] seller-muted">{st.historyLabel}</span>
          </div>

          {compareMode === "side" ? (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
              {/* Small BEFORE preview */}
              <div className="sm:col-span-4 flex flex-col gap-2">
                <div className="relative rounded-[28px] overflow-hidden border seller-divider seller-checker-bg aspect-square sm:aspect-[4/5] flex items-center justify-center">
                  <img
                    src={sourceUrl}
                    alt={st.beforeLabel}
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-[#0c1a3d]/85 text-white">
                    {st.beforeLabel}
                  </span>
                </div>
                <p className="text-[11px] seller-muted text-center">{st.bgPreserveNote}</p>
              </div>

              {/* Main larger AFTER preview */}
              <div className="sm:col-span-8 flex flex-col gap-2">
                <div className="relative rounded-[32px] overflow-hidden border seller-divider seller-checker-bg aspect-[4/3] flex items-center justify-center">
                  {enhanced ? (
                    <img
                      src={enhanced}
                      alt={st.afterLabel}
                      className={`w-full h-full object-contain transition-opacity duration-200 ${processing ? "opacity-60" : "opacity-100"}`}
                    />
                  ) : (
                    <p className="text-xs seller-muted">{st.noImageYet}</p>
                  )}
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-[#c6f03a] text-[#0c1a3d] shadow-sm">
                    {processing ? st.processing : st.afterLabel}
                  </span>
                  {processing && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <Loader2 className="w-8 h-8 animate-spin text-[#477fe8]" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden border seller-divider seller-checker-bg aspect-[4/3] select-none">
                <img
                  src={sourceUrl}
                  alt={st.beforeLabel}
                  className="absolute inset-0 w-full h-full object-contain"
                />
                {enhanced && (
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                  >
                    <img
                      src={enhanced}
                      alt={st.afterLabel}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#477fe8] pointer-events-none"
                  style={{ left: `${sliderPos}%` }}
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0c1a3d]/85 text-[10px] font-bold tracking-wider text-white">
                  {st.beforeLabel}
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#c6f03a] text-[10px] font-bold tracking-wider text-[#0c1a3d]">
                  {processing ? st.processing : st.afterLabel}
                </span>
              </div>
              <div className="flex items-center gap-3 px-1">
                <span className="text-[11px] font-semibold seller-muted">{st.beforeLabel}</span>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  aria-label="Compare before and after"
                  className="seller-range flex-1"
                />
                <span className="text-[11px] font-semibold seller-muted">{st.afterLabel}</span>
              </div>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t seller-divider">
            <button
              type="button"
              onClick={() => (editorOpen ? setEditorOpen(false) : openEditor())}
              className={`min-h-[44px] px-4 rounded-full text-sm flex items-center gap-2 cursor-pointer ${
                editorOpen ? "seller-btn-ink" : "seller-btn-secondary"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{editorOpen ? st.closeEditorBtn : st.editImageBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleRegenerate}
              className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${processing ? "animate-spin" : ""}`} />
              <span>{st.regenerateBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={!history.length}
              className="seller-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
              <span>{st.undoBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              className="seller-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{st.resetBtn}</span>
            </button>

            <div className="flex flex-wrap gap-2 ml-auto">
              <button
                type="button"
                onClick={handleAICheck}
                disabled={analyzing}
                className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{st.aiCheckBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => enhanced && exportResizedDownload(enhanced, 1080, activeParams.format, "kalasetu-studio-1080")}
                className="seller-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{st.export1080}</span>
              </button>

              <button
                type="button"
                onClick={() => enhanced && exportResizedDownload(enhanced, 600, activeParams.format, "kalasetu-studio-600")}
                className="seller-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs cursor-pointer"
              >
                {st.export600}
              </button>
            </div>
          </div>

          {/* Primary Save / Use for listing bar */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAttachOpen(true)}
              disabled={!products.length || !enhanced}
              className="seller-btn-ink min-h-[46px] px-5 rounded-full text-sm flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{st.saveEnhancedBtn}</span>
            </button>
            {onUseForNewListing && (
              <button
                type="button"
                onClick={() => onUseForNewListing(sourceUrl, enhanced || sourceUrl, category)}
                disabled={!enhanced}
                className="seller-btn-primary min-h-[46px] px-5 rounded-full text-sm flex items-center gap-2 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{st.useForNewListingBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Panel: Presets OR Active Image Editor */}
        <aside className="xl:col-span-4 space-y-5">
          {editorOpen ? (
            <div className="seller-card p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="seller-display text-base seller-heading flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4" />
                  {st.editImageBtn}
                </h2>
                <button
                  type="button"
                  onClick={cancelEditorChanges}
                  aria-label={s.common.close}
                  className="p-1.5 rounded-full seller-btn-secondary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Rotate controls */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold seller-heading">{st.rotateLabel}</span>
                  <span className="font-mono seller-muted tabular-nums">{draft.rotationDeg}°</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, rotationDeg: (d.rotationDeg - 90 + 360) % 360 }))}
                    className="seller-btn-secondary min-h-[40px] rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{st.rotateLeft}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, rotationDeg: (d.rotationDeg + 90) % 360 }))}
                    className="seller-btn-secondary min-h-[40px] rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{st.rotateRight}</span>
                  </button>
                </div>
              </div>

              {/* Crop ratio & zoom */}
              <div className="space-y-2">
                <p className="text-xs font-semibold seller-heading">{st.cropRatio}</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["1:1", "4:3", "4:5"] as AspectFormat[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDraft((d) => ({ ...d, format: f }))}
                      className={`min-h-[38px] rounded-xl font-mono text-xs font-semibold cursor-pointer ${
                        draft.format === f ? "seller-nav-item-active" : "seller-btn-secondary"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <StudioSlider
                label={st.cropZoom}
                value={Math.round(draft.cropZoom * 100)}
                min={100}
                max={220}
                suffix="%"
                onChange={(v) => setDraft((d) => ({ ...d, cropZoom: v / 100 }))}
              />

              {/* Background selector */}
              <div className="space-y-2">
                <p className="text-xs font-semibold seller-heading">{st.bgTitle}</p>
                <div className="grid grid-cols-2 gap-2">
                  {bgChoices.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          backdrop: bg.id,
                          removeBackground: bg.id !== "original",
                        }))
                      }
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                        draft.backdrop === bg.id ? "seller-nav-item-active" : "seller-btn-secondary"
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{
                          background:
                            bg.id === "original"
                              ? "linear-gradient(135deg, #94a3b8 50%, #e2e8f0 50%)"
                              : bg.swatch,
                        }}
                      />
                      <span className="truncate">{bg.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Adjustments */}
              <StudioSlider
                label={st.brightness}
                value={draft.brightness}
                min={-30}
                max={35}
                onChange={(v) => setDraft((d) => ({ ...d, brightness: v }))}
              />
              <StudioSlider
                label={st.contrast}
                value={draft.contrast}
                min={-25}
                max={35}
                onChange={(v) => setDraft((d) => ({ ...d, contrast: v }))}
              />
              <StudioSlider
                label={st.saturation}
                value={draft.saturation}
                min={-30}
                max={35}
                onChange={(v) => setDraft((d) => ({ ...d, saturation: v }))}
              />
              <StudioSlider
                label={st.sharpness}
                value={draft.sharpness}
                min={0}
                max={35}
                onChange={(v) => setDraft((d) => ({ ...d, sharpness: v }))}
              />

              <div className="flex gap-2 pt-2 border-t seller-divider">
                <button
                  type="button"
                  onClick={() => setDraft(NEUTRAL_EDIT)}
                  className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-xs cursor-pointer"
                >
                  {st.resetBtn}
                </button>
                <button
                  type="button"
                  onClick={applyEditorChanges}
                  className="seller-btn-primary flex-1 min-h-[44px] px-4 rounded-full text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{st.applyChangesBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="seller-card p-5 space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold seller-muted uppercase tracking-wider">{st.presetsTitle}</p>
                <div className="grid grid-cols-2 gap-2">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        applyPreset({
                          backdrop: p.backdrop,
                          brightness: p.brightness,
                          contrast: p.contrast,
                          saturation: p.saturation,
                          sharpness: p.sharpness,
                        })
                      }
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                        applied.backdrop === p.backdrop && applied.removeBackground
                          ? "seller-nav-item-active"
                          : "seller-btn-secondary"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 text-sm cursor-pointer p-3 seller-card-sub">
                <span className="font-medium seller-heading text-xs">{st.bgCleanupToggle}</span>
                <input
                  type="checkbox"
                  checked={applied.removeBackground && applied.backdrop !== "original"}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setHistory((prev) => [...prev.slice(-14), applied]);
                    setApplied((prev) => ({
                      ...prev,
                      removeBackground: checked,
                      backdrop: checked && prev.backdrop === "original" ? "white" : prev.backdrop,
                    }));
                  }}
                  className="w-4 h-4 accent-[#477fe8] cursor-pointer"
                />
              </label>

              {uploadedPhotos.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold seller-muted uppercase tracking-wider">
                    {st.galleryLabel} ({uploadedPhotos.length})
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {uploadedPhotos.map((ph) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => {
                          setSourceUrl(ph.url);
                          setAnalysis(null);
                        }}
                        className={`rounded-xl overflow-hidden border-2 cursor-pointer aspect-square ${
                          sourceUrl === ph.url ? "border-[#477fe8]" : "border-transparent"
                        }`}
                        title={ph.name}
                      >
                        <img src={ph.url} alt={ph.name} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {products.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold seller-muted uppercase tracking-wider">{st.catalogPicker}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {products.slice(0, 6).map((p) => {
                      const pickSrc = p.originalImageUrl || p.imageUrl;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSourceUrl(pickSrc);
                            setCategory(p.category);
                            setTargetProductId(p.id);
                            setAnalysis(null);
                          }}
                          className={`rounded-xl overflow-hidden border-2 cursor-pointer aspect-square ${
                            sourceUrl === pickSrc ? "border-[#477fe8]" : "border-transparent"
                          }`}
                          title={language === "hi" ? p.titleHi : p.titleEn}
                        >
                          <img src={p.imageUrl} alt={p.titleEn} className="w-full h-full object-cover" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AI Photo Feedback Card */}
          {analysis && (
            <div className="seller-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold seller-heading">{st.aiFeedbackTitle}</p>
                <VoiceButton
                  text={analysis.spokenTip}
                  language={language}
                  offline={offlineMode}
                  compact
                  label={s.common.listen}
                />
              </div>
              <span className="seller-badge seller-badge-info capitalize">
                {analysis.qualityScoreLabel.replace("_", " ")}
              </span>
              <p className="text-xs seller-heading leading-relaxed">{analysis.spokenTip}</p>
              <div className="space-y-1.5 text-[11px] seller-muted pt-2 border-t seller-divider">
                <p>{analysis.lightingFeedback}</p>
                <p>{analysis.framingFeedback}</p>
                <p>{analysis.backgroundFeedback}</p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Save to Existing Product Modal */}
      {attachOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="seller-modal-surface w-full max-w-md rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="seller-display text-lg seller-heading">{st.saveEnhancedBtn}</h3>
              <button
                type="button"
                onClick={() => setAttachOpen(false)}
                className="p-1.5 rounded-full seller-btn-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs seller-muted">{st.bgPreserveNote}</p>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold seller-muted">{st.selectTargetProduct}</span>
              <select
                value={targetProductId}
                onChange={(e) => setTargetProductId(e.target.value)}
                className="seller-select w-full min-h-[44px] px-3 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {language === "hi" ? p.titleHi : p.titleEn}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase seller-muted">{st.beforeLabel}</span>
                <img src={sourceUrl} alt="Original" className="w-full aspect-[4/3] object-cover rounded-xl border seller-divider" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase seller-muted">{st.afterLabel}</span>
                <img src={enhanced} alt="Enhanced" className="w-full aspect-[4/3] object-cover rounded-xl border seller-divider" />
              </div>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAttachOpen(false)}
                className="seller-btn-secondary flex-1 min-h-[44px] rounded-full text-sm cursor-pointer"
              >
                {s.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleSaveToProduct}
                disabled={savingToProduct}
                className="seller-btn-primary flex-1 min-h-[44px] rounded-full text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {savingToProduct && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{s.common.save}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StudioSlider({
  label,
  value,
  min,
  max,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="font-medium seller-heading">{label}</span>
        <span className="font-mono tabular-nums seller-muted">
          {!suffix && value > 0 ? `+${value}` : value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="seller-range w-full cursor-pointer"
      />
    </div>
  );
}
