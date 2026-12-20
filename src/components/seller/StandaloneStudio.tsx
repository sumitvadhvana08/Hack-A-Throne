import { useEffect, useState } from "react";
import { Download, Loader2, RotateCcw, Sliders, Upload } from "lucide-react";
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

const PRESETS: Array<{ label: string; backdrop: BackdropStyle; brightness: number; contrast: number; sat: number }> = [
  { label: "Clean White", backdrop: "white", brightness: 6, contrast: 8, sat: 6 },
  { label: "Warm Linen", backdrop: "linen", brightness: 4, contrast: 6, sat: 10 },
  { label: "Soft Stone", backdrop: "stone", brightness: 2, contrast: 10, sat: 4 },
  { label: "Sky Studio", backdrop: "ice", brightness: 5, contrast: 7, sat: 8 },
];

export function StandaloneStudio({
  products,
  language,
  offlineMode,
}: {
  products: Product[];
  language: LanguageCode;
  offlineMode: boolean;
}) {
  const [sourceUrl, setSourceUrl] = useState(
    products[0]?.imageUrl || "/src/assets/images/craft_blue_pottery_1797765149344.jpg"
  );
  const [category, setCategory] = useState<CraftCategory>(products[0]?.category || "pottery");
  const [backdrop, setBackdrop] = useState<BackdropStyle>("white");
  const [format, setFormat] = useState<AspectFormat>("4:3");
  const [removeBg, setRemoveBg] = useState(true);
  const [brightness, setBrightness] = useState(4);
  const [contrast, setContrast] = useState(6);
  const [saturation, setSaturation] = useState(6);
  const [sliderPos, setSliderPos] = useState(55);
  const [enhanced, setEnhanced] = useState("");
  const [processing, setProcessing] = useState(false);
  const [analysis, setAnalysis] = useState<ImageAnalysisOutput | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setProcessing(true);
    enhanceProductImage(sourceUrl, {
      backdrop,
      format,
      category,
      brightnessOffset: brightness,
      contrastOffset: contrast,
      saturationOffset: saturation,
      removeBackground: removeBg,
      outputSize: 960,
    })
      .then((res) => {
        if (alive) setEnhanced(res);
      })
      .catch(() => {
        if (alive) setEnhanced(sourceUrl);
      })
      .finally(() => {
        if (alive) setProcessing(false);
      });
    return () => {
      alive = false;
    };
  }, [sourceUrl, backdrop, format, category, brightness, contrast, saturation, removeBg]);

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSourceUrl(reader.result);
        setAnalysis(null);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAICheck() {
    setErrorMsg(null);
    if (offlineMode) {
      setErrorMsg("Offline mode active: on-device studio sliders work offline. Reconnect for Gemini vision feedback.");
      return;
    }
    setAnalyzing(true);
    try {
      const { analysis: out } = await api.analyzeImage({
        imageBase64: enhanced || sourceUrl,
        categoryHint: category,
        language,
      });
      setAnalysis(out);
      setBackdrop(out.recommendedBackdrop);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not analyze image.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">AI Product Photography</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">AI Image Studio</h1>
          <p className="text-sm text-ink-muted">Clean backgrounds, tune lighting, and export marketplace-ready crops while preserving natural colors.</p>
        </div>
        <label className="min-h-[44px] px-4 rounded-xl bg-white border border-hairline text-sm font-semibold text-ink hover:border-brand flex items-center gap-2 cursor-pointer w-fit">
          <Upload className="w-4 h-4 text-brand" />
          <span>Upload Photo</span>
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </label>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {errorMsg}
        </div>
      )}

      {/* 3-pane creative studio workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Presets & Quick Source Picker */}
        <aside className="xl:col-span-3 soft-card p-4 space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">Studio Presets</p>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setBackdrop(p.backdrop);
                    setBrightness(p.brightness);
                    setContrast(p.contrast);
                    setSaturation(p.sat);
                    setRemoveBg(true);
                  }}
                  className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    backdrop === p.backdrop
                      ? "bg-brand-soft border-brand text-brand"
                      : "bg-canvas border-hairline text-ink hover:bg-panel"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">Pick from Catalog</p>
            <div className="grid grid-cols-3 gap-2">
              {products.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSourceUrl(p.imageUrl);
                    setCategory(p.category);
                    setAnalysis(null);
                  }}
                  className={`rounded-xl overflow-hidden border cursor-pointer ${
                    sourceUrl === p.imageUrl ? "border-brand ring-2 ring-brand/20" : "border-hairline"
                  }`}
                >
                  <img src={p.imageUrl} alt={p.titleEn} className="w-full aspect-square object-cover" />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setBrightness(0);
              setContrast(0);
              setSaturation(0);
              setBackdrop("white");
              setRemoveBg(true);
            }}
            className="w-full min-h-[40px] rounded-xl border border-hairline text-xs font-medium text-ink-muted hover:text-ink flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Adjustments</span>
          </button>
        </aside>

        {/* Center: Interactive Before/After Canvas */}
        <div className="xl:col-span-6 soft-card p-4 space-y-4">
          <div className="relative rounded-[18px] overflow-hidden bg-panel aspect-[4/3] select-none">
            <img src={sourceUrl} alt="Original product" className="absolute inset-0 w-full h-full object-cover" />
            {enhanced && (
              <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}>
                <img src={enhanced} alt="Enhanced studio output" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="absolute top-0 bottom-0 w-0.5 bg-brand pointer-events-none" style={{ left: `${sliderPos}%` }} />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 text-[11px] font-semibold text-ink">
              Original
            </span>
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-brand text-[11px] font-semibold text-white">
              {processing ? "Processing..." : "Studio Output"}
            </span>
          </div>

          <div className="flex items-center gap-3 px-1">
            <span className="text-xs text-ink-muted">Before</span>
            <input
              type="range"
              min={5}
              max={95}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="flex-1 accent-brand cursor-pointer"
            />
            <span className="text-xs text-ink-muted">After</span>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={handleAICheck}
              disabled={analyzing}
              className="min-h-[44px] flex-1 px-4 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center justify-center gap-2 cursor-pointer"
            >
              {analyzing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>AI Quality Feedback</span>
            </button>
            <button
              type="button"
              onClick={() => enhanced && exportResizedDownload(enhanced, 1080, format, "kalasetu-1080")}
              className="min-h-[44px] px-4 rounded-xl bg-panel text-ink text-xs font-semibold hover:bg-hairline flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export 1080px</span>
            </button>
            <button
              type="button"
              onClick={() => enhanced && exportResizedDownload(enhanced, 600, format, "kalasetu-600")}
              className="min-h-[44px] px-4 rounded-xl border border-hairline text-ink text-xs font-semibold hover:bg-panel cursor-pointer"
            >
              600px Lite
            </button>
          </div>
        </div>

        {/* Right: Enhancement Sliders */}
        <aside className="xl:col-span-3 soft-card p-5 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Sliders className="w-4 h-4 text-brand" />
            <span>Enhancement Controls</span>
          </div>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span className="font-medium text-ink">Background Cleanup</span>
            <input
              type="checkbox"
              checked={removeBg}
              onChange={(e) => setRemoveBg(e.target.checked)}
              className="w-4 h-4 accent-brand cursor-pointer"
            />
          </label>

          <ControlSlider label="Brightness" value={brightness} min={-30} max={35} onChange={setBrightness} />
          <ControlSlider label="Contrast" value={contrast} min={-25} max={35} onChange={setContrast} />
          <ControlSlider label="Color Balance" value={saturation} min={-30} max={35} onChange={setSaturation} />

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">Crop Format</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(["1:1", "4:3", "4:5"] as AspectFormat[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`min-h-[38px] rounded-lg font-mono text-xs font-semibold border cursor-pointer ${
                    format === f ? "border-brand bg-brand-soft text-brand" : "border-hairline text-ink-muted"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {analysis && (
            <div className="p-3.5 rounded-xl bg-brand-soft/60 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-brand capitalize">{analysis.qualityScoreLabel.replace("_", " ")}</span>
                <VoiceButton text={analysis.spokenTip} language={language} offline={offlineMode} compact />
              </div>
              <p className="text-ink leading-relaxed">{analysis.spokenTip}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function ControlSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-mono tabular-nums text-ink-muted">{value > 0 ? `+${value}` : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-brand cursor-pointer"
      />
    </div>
  );
}
