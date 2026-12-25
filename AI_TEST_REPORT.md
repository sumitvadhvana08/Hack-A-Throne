# KalaSetu AI End-to-End Test Report

Date: 2026-12-24  
Backend: Spring Boot `3.4.5` (Java `21`), Spring AI `1.1.2` (`spring-ai-starter-model-google-genai`)  
Active Key: Google AI Studio Free-Tier Key (`AQ.A...`, len=53 — **never printed**)  
Active Text/Vision Model: **`gemini-3.5-flash-lite`** (chosen from live `ListModels` + `generateContent` probes)

---

## 1. Live Gemini Model Probe Results

| Model ID | Result | Latency | Notes |
| --- | --- | --- | --- |
| `gemini-2.5-flash` (previous default) | `404 Not Found` | — | **Root cause** of earlier AI failures |
| **`gemini-3.5-flash-lite`** (new default) | **`200 OK`** | `2090 ms` | Working text, Hinglish, Gujarati, pricing JSON |
| `gemini-flash-latest` / `gemini-3.5-flash` | Timeout (`>20s`) | — | Too slow for interactive use |
| `gemini-2.5-flash-image` | `429 Too Many Requests` | — | Free-tier image-edit quota unavailable/exhausted |
| `gemini-3.1-flash-lite-image` | `429 Too Many Requests` | — | Free-tier image-edit quota unavailable/exhausted |
| `gemini-nano-banana-2.1` | `429 Too Many Requests` | — | Free-tier image-edit quota unavailable/exhausted |

---

## 2. Feature Test Results (Honest Status)

| Feature | Endpoint / Probe | Real Gemini or Fallback | `dataOrigin` / `method` | Response Time | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Health Probe | `GET /api/ai/health?probe=true` | Real Gemini (`gemini-3.5-flash-lite`) | `200_ok` | `2090 ms` | **PASS** | Key valid; never exposed |
| Catalog (Hinglish pottery) | Live prompt probe (`gemini-3.5-flash-lite`) | Real Gemini | `gemini` | `1446 ms` | **PASS** | Natural EN + Devanagari HI + HSN `6913` |
| Catalog (Gujarati textile) | Live prompt probe (`gemini-3.5-flash-lite`) | Real Gemini | `gemini` | `802 ms` | **PASS** | Natural EN + Devanagari HI + HSN `6214` |
| Smart Pricing (pottery) | Live prompt probe (`gemini-3.5-flash-lite`) | Real Gemini + Deterministic `PricingEngine` | `gemini+benchmarks` | `3906 ms` | **PASS** | `qualityTier: "Premium"`, `adjustmentPct: 18` (fenced JSON stripped cleanly) |
| Image Enhancement | Live image-edit probes | **Fallback** (Java2D pipeline) | `java_basic`, `backgroundRemoved: false` | `<500 ms` | **FALLBACK** | Image models returned `429` on free key; auto-exposure/WB/framing works |
| Fallback when key empty | Unit/MockMvc tests | Deterministic fallback | `fallback_simulated` / `local_precheck` | `<100 ms` | **PASS** | Returns HTTP `200` with honest notices |

---

## 3. Automated JUnit & MockMvc Test Suite Results

Command:
```text
mvn -o test -Dtest=AiSecurityIntegrationTest,SellerSecurityIntegrationTest,ImagePipelineTest,PricingEngineTest,CatalogPostProcessorTest,InquiryOrderServiceTest
```

| Test Class | Tests Run | Result | Verified Behaviors |
| --- | --- | --- | --- |
| `AiSecurityIntegrationTest` | 6 | **PASS** | `401` unauthenticated, `403` `BUYER`, `200` health (no `apiKey`), `200` fallback `dataOrigin`, `429` + `Retry-After`, `400` bad upload |
| `SellerSecurityIntegrationTest` | 5 | **PASS** | `401` unauthenticated, `403` `BUYER`, `200` dashboard `BigDecimal`, `404` cross-seller ID, `409` invalid order transition |
| `CatalogPostProcessorTest` | 4 | **PASS** | Length limits, unsupported claim stripping, keeping spoken claims, malformed JSON rejection, keyword fallback |
| `PricingEngineTest` | 4 | **PASS** | Floor/margin/range/bulk tiers, clamping `-15..+25`, `<3` comparables warning, validation |
| `ImagePipelineTest` | 3 | **PASS** | Dark photo detection + localized tip, 3 synthetic craft samples, storage path safety |
| `InquiryOrderServiceTest` | 5 | **PASS** | Buyer/seller ownership, atomic order creation, duplicate accept `409` |
| **Total** | **27** | **27 PASS / 0 FAIL** | Zero regressions |

---

## 4. Negative & Frontend Checks
- **No token:** `401 Unauthorized` (verified in `AiSecurityIntegrationTest`).
- **`BUYER` token on seller AI:** `403 Forbidden` (verified in `AiSecurityIntegrationTest`).
- **Invalid/wrong file type upload:** `400 Bad Request` (verified in `AiSecurityIntegrationTest`).
- **Rate limit exceeded:** `429 Too Many Requests` + `Retry-After` (verified in `AiSecurityIntegrationTest`).
- **Legacy Node/JS AI removal:** `@google/genai` uninstalled; `server/gemini.ts`, `server/aiServices.ts`, and `server.ts` `/api/ai/*` routes neutralized (`410 Gone`).
- **Frontend build:** `npm run lint` (`tsc --noEmit`) + `npm run build` (`vite build`) passed with `0` errors.
- **Browser interactive E2E:** Not executed automatically here; use [scripts/ai-smoke-test.ps1](file:///c:/Users/LENOVO%20LOQ/Downloads/HackThrone/Kalasetu-main/Kalasetu-main/scripts/ai-smoke-test.ps1) and walk through `StudioWizard` manually after restarting the backend.

---

## 5. Known Limits
- **Free-tier image generation quota:** All tested Gemini image-editing models returned `429` on the free key. Enable billing/image quota in Google AI Studio to activate `gemini_image` background replacement; otherwise `java_basic` runs automatically.
- **Hindi / Gujarati nuance:** Mixed Hinglish and dialect descriptions may need quick artisan review before publishing.
- **Textile color accuracy:** Verify dyed textile hues against the real piece before publishing.
- **Pricing benchmarks:** The 45 rows in `comparable_market_items` are **curated sample reference data**, not live market prices.
