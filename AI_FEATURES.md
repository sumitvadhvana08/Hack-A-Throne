# KalaSetu AI Features Guide (Spring AI + Google Gemini)

This guide covers setup, endpoints, fallback behavior, honest data boundaries, known limits, and a 2-minute demo script for KalaSetu's 3 AI features:
1. **AI Image Enhancer** (`/api/ai/analyze-image`, `/api/ai/enhance-image`)
2. **AI Description Generator** (`/api/ai/transcribe`, `/api/ai/catalog`)
3. **AI Smart Pricing** (`/api/ai/pricing`)

---

## 1. Setup (`GEMINI_API_KEY`)

1. Generate an API key in [Google AI Studio](https://aistudio.google.com/).
2. Add the key to `backend/.env` (never commit real keys, never put it in the frontend):

```env
GEMINI_API_KEY=your_google_ai_studio_key
# Optional overrides (configurable without code changes):
GEMINI_TEXT_MODEL=gemini-3.5-flash-lite
GEMINI_VISION_MODEL=gemini-3.5-flash-lite
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
AI_TIMEOUT_SECONDS=30
AI_MAX_RETRIES=1
AI_RATE_LIMIT_PER_HOUR=20
AI_UPLOAD_DIR=uploads
```

> **Note:** Spring AI uses `spring-ai-starter-model-google-genai` (BOM `1.1.2`) in **Gemini Developer API Key** mode — no Vertex AI or GCP service account is required. If `GEMINI_API_KEY` is empty, the backend starts cleanly and uses deterministic fallbacks. Because Google has scheduled `gemini-2.5-*` models for eventual deprecation, override `GEMINI_*_MODEL` env vars whenever you migrate to newer Gemini 3.x model IDs.

---

## 2. REST API Reference & `curl` Examples

All seller AI endpoints require `Authorization: Bearer <SELLER_JWT>` (or `ADMIN`).  
Unauthorized requests return `401`; `BUYER` tokens return `403`; invalid/oversized uploads return `400`; rate limit exceeded returns `429` with `Retry-After`.

### Health Check
```bash
curl -H "Authorization: Bearer <SELLER_JWT>" http://localhost:8080/api/ai/health
```

### 1. Analyze Product Photo
```bash
curl -X POST http://localhost:8080/api/ai/analyze-image \
  -H "Authorization: Bearer <SELLER_JWT>" \
  -F "image=@sample.jpg" \
  -F "categoryHint=pottery" \
  -F "language=hi"
```

### 2. Enhance Product Photo
```bash
curl -X POST http://localhost:8080/api/ai/enhance-image \
  -H "Authorization: Bearer <SELLER_JWT>" \
  -F "image=@sample.jpg" \
  -F "backdrop=linen" \
  -F "aspectRatio=1:1" \
  -F "outputSize=1024"
```
Returns `/uploads/{userId}/{uuid}.jpg` for both `originalImageUrl` and `enhancedImageUrl`.

### 3. Transcribe Voice Note
```bash
curl -X POST http://localhost:8080/api/ai/transcribe \
  -H "Authorization: Bearer <SELLER_JWT>" \
  -F "audio=@note.webm" \
  -F "sourceLanguage=hi"
```

### 4. Generate Bilingual Catalog Listing (EN + Devanagari HI)
```bash
curl -X POST http://localhost:8080/api/ai/catalog \
  -H "Authorization: Bearer <SELLER_JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "transcript": "Jaipur blue pottery flower vase 10 inch cobalt floral design",
    "sourceLanguage": "en",
    "category": "pottery"
  }'
```

### 5. Smart Fair Pricing
```bash
curl -X POST http://localhost:8080/api/ai/pricing \
  -H "Authorization: Bearer <SELLER_JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "category": "pottery",
    "titleEn": "Jaipur Blue Pottery Vase",
    "descriptionEn": "Hand-painted quartz glazed floral vase",
    "materials": ["quartz", "blue pottery", "ceramic"],
    "rawMaterialCost": 250,
    "laborHours": 8,
    "hourlyLaborRate": 65,
    "packagingCost": 60,
    "transportCost": 50,
    "desiredMarginPct": 35,
    "quantity": 1
  }'
```

---

## 3. Real AI vs. Deterministic vs. Curated Sample Data

| Capability | Real Gemini AI (when key set) | Deterministic / Fallback (no key or error) | Data Origin |
| --- | --- | --- | --- |
| Image analysis | Vision quality, clutter & localized tips | Java2D brightness histogram, Laplacian blur variance, dominant hex colors | `gemini` / `local_precheck` |
| Image enhancement | Gemini image-editing (`gemini_image`) + color-distance post-check | Java2D auto-exposure, gentle gray-world white balance, aspect crop, studio backdrop (`backgroundRemoved: false`) | `gemini_image` / `java_basic` |
| Voice transcription | Multimodal Gemini audio transcription | Empty transcript + message instructing browser Web Speech / typing | `gemini` / `fallback_simulated` |
| Auto-cataloger | Bilingual EN + Devanagari HI JSON (1 retry on malformed JSON) + post-processor | Keyword template (`saree`, `pottery`, `wood`, `brass`, `jewelry`) | `gemini` / `fallback_simulated` |
| Smart pricing | Quality tier, clamped `-15%..+25%` adjustment, EN/HI reason, tips | Pure Java `PricingEngine` (floor + margin + bulk tiers) + MySQL benchmarks | `gemini+benchmarks` / `benchmarks_only` / `fallback_simulated` |
| Market benchmarks | — | 45 curated reference sample rows (9 per category) | `CURATED_SAMPLE_DATA` (not live market prices) |

Identical `/api/ai/catalog` and `/api/ai/pricing` requests are cached in memory for 10 minutes (`AiResponseCache`) using a SHA-256 input hash to conserve API quota during demos.

---

## 4. Security & Cost Controls
- **Auth & RBAC:** `SELLER`/`ADMIN` required for seller AI endpoints; `BUYER` gets `403`; unauthenticated gets `401`.
- **Rate Limiting:** 20 calls/hour per `(userId, feature)` (`AiRateLimiter`) returning `429` with `Retry-After`.
- **Upload Safety:** Magic-byte verification for images (`JPEG/PNG/WEBP`, max `8 MB`, >4000 px downscaled, EXIF stripped) and audio (`WEBM/OGG/MP3/WAV/M4A`, max `5 MB`). Path traversal blocked in `LocalImageStorageService`.
- **Prompt-Injection Safety:** Untrusted artisan inputs wrapped in `<<<USER_DATA>>>` blocks; templates loaded with `String.replace("{{key}}", val)` (never `String.formatted()`).
- **Honesty Rules:** `CatalogPostProcessor` strips unsupported claims (`GI tag`, `organic`, `pure silk`, etc.) unless stated by the artisan and labels HSN/GeM as `suggested, please verify`.
- **Audit Logging:** `ai_jobs` records only `type`, `status`, `durationMs`, and `errorCode` — never full prompts, transcripts, or images.

---

## 5. Known Limits
- **Free-tier quotas:** Gemini free tier enforces per-minute and daily limits; keep `AiResponseCache` active during live demos.
- **Hindi / Gujarati accuracy:** Mixed Hinglish or regional dialects may need quick artisan review before publishing.
- **Textile color accuracy:** Even with AI image editing, always verify dyed textile hues against the physical piece. If RGB distance exceeds threshold, the backend automatically switches to `java_basic`.
- **Benchmarks:** The 45 rows in `comparable_market_items` are curated reference sample data, not live marketplace scrapes.

---

## 6. 2-Minute Demo Script
1. **Photo (20s):** Sign in as a **Seller** → open **Studio Wizard** → select or upload a raw pottery/saree photo.
2. **Enhance (20s):** Click **Analyze / Enhance** → show the local lighting/focus scores, dominant colors, and before/after studio comparison (`java_basic` notice when Gemini key is absent).
3. **Voice Note (20s):** Move to Step 2 → record a short Hindi/English description (or type `"Jaipur blue pottery 10 inch cobalt floral vase"`).
4. **Listing (20s):** Click **Generate Catalog** → highlight editable EN + Devanagari HI titles, bullets, tags, and `"suggested, please verify"` HSN/GeM codes.
5. **Price (25s):** Move to Step 3 → enter raw material (`250`), labor (`8 hrs @ ₹65`), packaging (`60`), transport (`50`) → click **Suggest Fair Price** → show floor cost, range, `10+/25+/50+` bulk tiers, and reference benchmarks.
6. **Publish (15s):** Review Step 4 and click **Publish** → switch to a **Buyer** tab to view the live listing.
