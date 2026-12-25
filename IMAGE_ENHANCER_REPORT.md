# KalaSetu AI Photo Studio — Phase 3 Verification Report

Generated: 2026-12-25  
Backend Pipeline: `GeminiImageEnhancementService` (v3 identity-locked)  
Image-to-Image Model: Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-9b`  
Stage A & AI Judge Model: Google Gemini `gemini-3.5-flash-lite` (note: Gemini image generation model `gemini-2.5-flash-image` was replaced earlier with Cloudflare FLUX.2 Klein 9B due to Gemini free-tier image-generation quota limits)

## 1. Test Dataset (`backend/src/test/resources/images/`)

8 images were assembled from the project's existing craft assets and uploads (plus 1 simulated low-light blurry phone shot). Exact substitutes are noted honestly:

| # | File | Subject | Source / Honesty Note |
|---|------|---------|-----------------------|
| 01 | `01_blue_white_vase.jpg` | Blue-and-white painted ceramic vase | Repo asset (`craft_blue_pottery`) |
| 02 | `02_silk_saree.jpg` | Folded blue silk saree with gold zari border | Repo asset (`craft_banarasi_silk`) — studio fold rather than bed photo |
| 03 | `03_brass_bird_dhokra.jpg` | Antique brass Dhokra bird figurine | Repo asset (`craft_dhokra_brass`) — used in place of a brass diya |
| 04 | `04_carved_wood_elephant.jpg` | Carved wooden filigree elephant | Repo asset (`craft_wooden_elephant`) — used in place of a carved wooden box |
| 05 | `05_silver_jewelry_necklace.jpg` | Silver/pink embroidered necklace & earrings set | Uploaded product photo (`uploads/3/094dcf...jpg`) |
| 06 | `06_woven_cane_baskets.jpg` | Pair of woven cane/rattan baskets | Repo asset (`landing_craft_cane_basket`) |
| 07 | `07_bidri_pitcher.jpg` | Dark metal Bidri inlaid pitcher/ewer | Repo asset (`landing_craft_bidri_vase`) — used in place of a ceramic mug |
| 08 | `08_dark_blurry_vase.jpg` | Darkened (28% brightness) & downscaled blurry vase | Synthetic low-light blurry shot generated from `01_blue_white_vase.jpg` |

> If you want to test raw messy phone photos of a brass diya, carved wooden box, ceramic mug, or saree on a bed, drop them into `backend/src/test/resources/images/` and re-run the script.

## 2. Live Run Results (`build/image-debug/report.html`)

All generated images below were **opened and visually inspected** alongside their inputs.

| # | Sample | Stage A (`productType` / `category` / `conf`) | Recipe | STUDIO Method / Judge / Time | LIFESTYLE Method / Judge / Time | Visual Inspection Verdict |
|---|--------|-----------------------------------------------|--------|------------------------------|---------------------------------|---------------------------|
| 01 | Blue-white vase | `blue and white ceramic vase` / `pottery` / `0.98` | `vase_flower_pot` | `cloudflare_flux` — PASS (`conf=0.95`, `3369ms`) | `cloudflare_flux` — PASS (`conf=0.95`, `3254ms`) | **PASS** — Floral cobalt pattern, rim, base, and glaze faithfully preserved; white flowers rise cleanly from the opening on a warm wood console. |
| 02 | Silk saree | `folded blue silk saree with gold zari border` / `textile` / `0.95` | `textile_saree_dupatta` | `cloudflare_flux` — PASS (`conf=0.95`, `3550ms`) | `cloudflare_flux` — PASS (`conf=0.95`, `4195ms`) | **PASS** — Exact royal blue silk color and gold paisley zari preserved; lifestyle adds a small brass diya and marigold petals off the fabric without hiding patterns. |
| 03 | Brass Dhokra bird | Initial run: Gemini `503 UNAVAILABLE`. Retry: `metal bird figurine` / `metalwork` / `0.95` | `wooden_toy_carved_decor` (on retry) | **NOT GENERATED** — Cloudflare HTTP `429` (`code 4006`: daily 10,000 free neurons exhausted) | **NOT GENERATED** — same daily neuron quota exhausted | **FALLBACK (`ai_cutout`)** — Honestly marked ungenerated live; production backend falls back to `java_cutout` automatically on `429`. |
| 04 | Carved wood elephant | `carved wooden elephant figurine` / `wood` / `0.98` | `wooden_toy_carved_decor` | `cloudflare_flux` — PASS (`conf=0.95`, `2594ms`) | `cloudflare_flux` — PASS (`conf=0.98`, `3179ms`) | **PASS** — Filigree cutouts, trunk curve, tusks, and wood grain match identically; clean walnut shelf scene with blurred green plant. |
| 05 | Silver jewelry set | `pink embroidered necklace and earrings set...` / `jewelry` / `0.95` | `jewelry` | `cloudflare_flux` — PASS (`conf=0.95`, `3600ms`) | `cloudflare_flux` — PASS (`conf=0.95`, `4309ms`) | **PASS** — Tulip embroidery, pink/green beads, pearls, and silver settings preserved on a charcoal velvet bust; zero people shown. |
| 06 | Woven cane baskets | `woven rattan vases` / `wood` / `0.95` | `vase_flower_pot` | `cloudflare_flux` — PASS (`conf=0.95`, `3161ms`) | `cloudflare_flux` — PASS (`conf=0.95`, `4083ms`) | **PASS** — Both baskets keep exact open-lattice weave and proportions; tasteful eucalyptus and pampas stems sit inside the openings with natural shadows. |
| 07 | Bidri pitcher | `metal pitcher with intricate floral engravings` / `metalwork` / `0.95` | `NONE` during run (updated after run) | `cloudflare_flux` — PASS (`conf=0.98`, `2916ms`) | SKIPPED (`no_recipe_studio_only`) — not re-run after recipe edit due to CF daily neuron limit | **PASS (STUDIO only)** — Clean extraction from dark slate onto pure white with silver floral inlay preserved. |
| 08 | Dark blurry vase | `blue and white ceramic vase` / `pottery` / `0.95` | `vase_flower_pot` | `cloudflare_flux` — PASS (`conf=0.95`, `3056ms`) | `cloudflare_flux` — PASS (`conf=0.95`, `3319ms`) | **PASS (with note)** — Dramatically rescued from a near-black blurry input (`08_dark_blurry_vase-input.jpg`); overall silhouette and blue-white palette match, though fine micro-motifs are slightly re-interpreted because the input lost high-frequency detail. |

Judge invariants across **all 13 completed AI outputs**:
- `sameProduct=true`, `sameShape=true`, `samePattern=true`, `sameColors=true`, `productFullyVisible=true`
- `propsHidePattern=false`, `addedTextOrLogoOrWatermark=false`, `peopleShown=false`
- Judge confidence range: `0.95` – `0.98` (gate threshold: `0.70`)

## 3. Provider & Fallback Findings

- **Why Gemini image generation was not used:** `gemini-2.5-flash-image` is unavailable/zero-quota on the free Gemini API key; image editing runs through Cloudflare Workers AI (`@cf/black-forest-labs/flux-2-klein-9b`) while Gemini (`gemini-3.5-flash-lite`) handles Stage A vision analysis and the AI judge.
- **Transient Gemini `503` observed:** Sample `03` hit a short `UNAVAILABLE` spike on Stage A, then succeeded (`1851ms`) on retry.
- **Cloudflare free-tier daily limit observed:** After 13 live FLUX.2 Klein 9B calls (`7` studio + `6` lifestyle), Cloudflare returned HTTP `429` (`code 4006`): *"you have used up your daily free allocation of 10,000 neurons"*.
  - Recommendation for free-tier demos: set `AI_IMAGE_CANDIDATES=1` in `.env` so each click uses half as many neurons.
  - When Cloudflare returns `429`, `GeminiImageEnhancementService` falls back safely to `java_cutout` (`ai_cutout`) without failing the user request or returning an unverified image.
- **Recipe iteration made:** Sample `07` (`"metal pitcher with intricate floral engravings"`) had no recipe match during the run. Added `"pitcher"`, `"ewer"`, and `"jug"` to `vase_flower_pot` in `backend/src/main/resources/prompts/scene-recipes.json`. (Not re-run live yet because the Cloudflare daily free quota is exhausted for today.)

## 4. Key-Empty Run & Automated Assertions (`ImageEnhancementPhase3Test`)

All 5 test methods in `backend/src/test/java/com/kalasetu/api/service/ai/ImageEnhancementPhase3Test.java` and all 7 in `ImageEnhancementV3Test.java` passed (`12/12`, `0` failures, `0` errors):
- Dataset contains 8 readable images in `src/test/resources/images/`.
- Vase never passes masked verification against saree, brass bird, or wooden elephant.
- Judge rejects `propsHidePattern=true` and `peopleShown=true` when `peoplePolicy` forbids people (`allowModels=false`).
- Failed lifestyle outputs are dropped (`galleryImages` is empty, never returned).
- Key-empty run (`GEMINI_API_KEY` empty and Cloudflare unconfigured) returns a valid `ai_cutout` (`aiGeneratedScene=false`, `galleryImages=[]`) for all 8 real images with exact output sizes (`1600×1600` for `1:1`, `1600×1200` for `4:3`, `1280×1600` for `4:5`).
- Verified visually on `build/image-debug/phase3-key-empty/out-2.jpg` (`out-1.jpg` is the stored original copy): preserves the real vase identically at `1600×1600` on white, with minor color-distance cutout artifacts (residual original tabletop shadow to the right and slightly detached synthetic drop shadow) — expected when running Java-only without an external `BG_REMOVAL_URL` segmentation server or Cloudflare FLUX.2 Klein 9B.

## 5. Artifacts Generated
- Side-by-side HTML sheet: `build/image-debug/report.html`
- Live outputs & JSON metrics: `build/image-debug/phase3/` (`*-input.jpg`, `*-studio.jpg`, `*-lifestyle.jpg`, `results.json`)
- Key-empty outputs: `build/image-debug/phase3-key-empty/`
