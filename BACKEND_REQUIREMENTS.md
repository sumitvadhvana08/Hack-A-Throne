# KalaSetu — Backend Development Requirements & Technical Blueprint

**Target Stack:** Java 21, Spring Boot 3.x, Spring Web, Spring Data JPA, Spring Security, MySQL 8.x, JWT (Access + Refresh Tokens), Bean Validation (`jakarta.validation`), Lombok  
**Analyzed Frontend:** `Kalasetu-main` (React 19 + TypeScript + Vite 8 + Tailwind CSS v4)  
**Current Prototype Backend (to be replaced):** Node.js + Express (`server.ts`) backed by in-memory / local JSON (`data/db.json`) and optional Gemini AI (`server/aiServices.ts`).

---

## 1. Frontend Project Analysis

### 1.1 Tech Stack & Architecture
- **Frontend Framework:** React 19 (`src/App.tsx`, `src/main.tsx`) with custom `window.history.pushState` / `popstate` client-side routing (`normalizePath(window.location.pathname)`).
- **Styling & Animation:** Tailwind CSS v4 (`src/index.css`), GSAP + ScrollTrigger (`src/lib/gsapSetup.ts`), Lenis smooth scroll, Framer Motion, Lucide React icons.
- **Internationalization:** Static dictionary in `src/i18n/translations.ts` supporting `"en"` (English), `"hi"` (Hindi), and `"gu"` (Gujarati), persisted in `localStorage` (`kalasetu_lang`).
- **Offline Support:** `src/lib/offlineQueue.ts` persists queued product drafts in `localStorage` (`kalasetu_offline_queue_v1`) when `offlineMode` is toggled on in Seller App.
- **Theme & Role State:** `localStorage` keys `kalasetu_theme` (`"light" | "dark"`) and `kalasetu_role` (`"guest" | "seller" | "buyer" | "admin"`).

### 1.2 Complete Route & Page Inventory (`src/App.tsx`)

| Route Pattern | Component | Purpose |
| :--- | :--- | :--- |
| `/`, `/features`, `/how-it-works`, fallback | `LandingPage` | Editorial showcase, hero, craft story, scroll-pinned featured drop, role/plan cards, cluster directory preview, newsletter subscription form. |
| `/login`, `/login?role=seller\|buyer` | `AuthViews` (`mode="login"`) | Role-selectable login form (`email`, `password`, `rememberMe`, `showPassword`). Currently UI-only demo with prefilled `DEMO_DEFAULTS`. |
| `/register`, `/register?role=seller\|buyer` | `AuthViews` (`mode="register"`) | Role-selectable signup form (`fullName`, `extraField` [cluster or business name], `email`, `password`, `confirmPassword`) + simulated 6-digit email OTP verification step (`123456`). |
| `/select-role` | `AuthViews` (`mode="select-role"`) | Workspace chooser: Artisan/Seller, Buyer, or Cluster Admin. |
| `/onboarding` | `AuthViews` (`mode="onboarding"`) | Guided role setup: Seller (`preferredLanguage`, `craftFocus`, `cluster`) or Buyer (`businessName`, `location`). |
| `/seller/dashboard` | `SellerApp` (`dashboard`) | Artisan KPIs, notifications list (mark as read), offline queue sync banner, quick actions. |
| `/seller/products` | `SellerApp` (`products`) | Artisan product catalog CRUD, publish/draft toggle, GeM JSON export modal (`GET /api/products/:id/gem-export`), delete with undo. |
| `/seller/products/new` | `App` opens `StudioWizard` | Intercepted in `navigate()` to open the 4-step `StudioWizard` modal over `/seller/products`. |
| `/seller/studio` | `StandaloneStudio` | Standalone AI photo enhancer (backdrop, aspect ratio, brightness/contrast/saturation, AI image quality analysis, download). |
| `/seller/pricing` | `PricingAssistantPage` | Cost breakdown calculator + AI fair pricing & comparable market items (`POST /api/ai/pricing`, `PATCH /api/products/:id`). |
| `/seller/orders` | `SellerApp` (`orders` + inquiries) | View buyer RFQs/inquiries (`accept`, `counter` modal, `decline`) and advance order statuses (`confirmed` -> `in_production` -> `shipped` -> `completed`). |
| `/seller/messages` | `SellerApp` (`messages`) | Thread-based chat with buyers + on-demand message translation (`POST /api/ai/translate`). |
| `/seller/analytics` | `SellerApp` (`analytics`) | Views, inquiry conversion, revenue summaries derived from products/orders. |
| `/seller/profile` | `SellerApp` (`profile`) | Edit artisan `bio`, `productionCapacity`, `preferredLanguage`, switch active demo artisan. |
| `/buyer/dashboard` | `BuyerApp` (`dashboard`) | Buyer sourcing home: promotional carousel, categories grid, curated product sections, quick links. |
| `/buyer/explore`, `/marketplace/explore` | `BuyerApp` (`explore`) | Searchable/filterable catalog with AI natural-language search (`POST /api/ai/buyer-search`), category/price/MOQ filters. |
| `/buyer/categories`, `/buyer/category/:slug` | `BuyerApp` (`categories` / `category`) | Category browsing (`textile`, `pottery`, `metalwork`, `wood`, `jewelry` + mapped sub-slugs). |
| `/buyer/products/:id` | `BuyerApp` (`product-detail`) | Full product details, artisan cluster info, save/bookmark toggle, Bulk RFQ / Inquiry modal (`POST /api/inquiries`). |
| `/buyer/artisans` | `BuyerApp` (`artisans`) | Verified artisan cluster directory + save/bookmark artisan toggle + direct message jump. |
| `/buyer/quotations` | `BuyerApp` (`quotations`) | Buyer RFQ list; accept or counter seller counter-offers (`POST /api/inquiries/:id/respond`). |
| `/buyer/orders` | `BuyerApp` (`orders`) | Track confirmed orders through production/shipping milestones. |
| `/buyer/messages` | `BuyerApp` (`messages`) | Thread-based chat with artisans + message translation. |
| `/buyer/saved` | `BuyerApp` (`saved`) | Saved products & saved artisans. |
| `/buyer/profile`, `/buyer/settings` | `BuyerApp` (`profile` / `settings`) | Edit buyer organization profile (`businessName`, `contactPerson`, `businessCategory`, `businessType`, `location`, `expectedMonthlyQty`). |
| `/admin` | `AdminConsole` | Overview metrics (`GET /api/admin/metrics`), artisan GI/verification toggle, product publish/moderation toggle, order oversight. |

### 1.3 Forms, Inputs & Validation Rules Observed in Source Code
1. **Newsletter Form (`LandingPage.tsx`)**:
   - Input: `email` (`type="email"`, `required`).
   - Backend validation (`server.ts`): Regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
2. **Login & Signup Forms (`AuthViews.tsx`)**:
   - Login fields: `accountRole` (`"seller" | "buyer"`), `email`, `password`, `rememberMe`. Validation: non-empty `email` and `password`.
   - Register fields: `accountRole`, `fullName`, `extraField` (cluster/town for seller; business name for buyer), `email`, `password`, `confirmPassword`, plus `otpCode` (6 digits). Validation: `fullName` non-empty, `password === confirmPassword`, `otpCode === "123456"` (simulated).
   - **Gap:** Currently `AuthViews.tsx` does **not** call `/api/auth/login` or `/api/auth/register`; it only navigates locally. Meanwhile `server.ts` only has a legacy `POST /api/auth/otp-demo` endpoint for phone OTP (`1234`).
3. **Onboarding Form (`AuthViews.tsx`)**:
   - Seller: `preferredLanguage` (`en|hi|gu`), `craftFocus` (`textile|pottery|metalwork|wood|jewelry`), `cluster`. Calls `PATCH /api/artisans/:id`.
   - Buyer: `businessName`, `location`. Calls `PATCH /api/buyer/profile`.
4. **4-Step StudioWizard (`StudioWizard.tsx`)**:
   - Step 1 (Photo): `category`, `rawImageUrl` / file upload / camera frame, `backdrop` (`white|stone|linen|ice`), `format` (`1:1|4:3|4:5`). Calls `POST /api/ai/analyze-image`.
   - Step 2 (Voice & Catalog): Audio recording or transcript text, `sourceLanguage`. Calls `POST /api/ai/transcribe`, `POST /api/ai/catalog`.
   - Step 3 (Pricing): `rawMaterialCost`, `laborHours`, `hourlyLaborRate`, `packagingCost`, `transportCost`, `desiredMarginPct`. Calls `POST /api/ai/pricing`.
   - Step 4 (Review & Publish): `titleEn`, `titleHi`, `descriptionEn`, `descriptionHi`, `price`, `moq`, `stock`, `hsnCode`, `gemCategory`, `dimensions`, `weight`, `productionDays`, `published`. Calls `POST /api/products` (or saves to `localStorage` if `offlineMode === true`).
5. **Pricing Assistant (`PricingAssistantPage.tsx`)**:
   - Inputs: `selectedId`, `category`, `rawMaterialCost`, `laborHours`, `hourlyRate`, `packagingCost`, `transportCost`, `desiredMarginPct`, `editablePrice`. Calls `POST /api/ai/pricing` and `PATCH /api/products/:id`.
6. **Bulk RFQ / Inquiry Form (`BuyerApp.tsx`)**:
   - Inputs: `productId`, `buyerName`, `organization`, `buyerType` (`b2b_retailer|exporter|government_gem|boutique`), `quantity` (>= 1), `offeredPricePerUnit` (>= 1), `deliveryLocation`, `requiredByDate`, `message`. Calls `POST /api/inquiries`.
7. **Quotation Counter/Response (`SellerApp.tsx` & `BuyerApp.tsx`)**:
   - Inputs: `status` (`countered|accepted|declined`), `counterPricePerUnit`, `productionTimelineDays`, `artisanResponse`. Calls `POST /api/inquiries/:id/respond`. Accepting automatically creates a `MarketplaceOrder`.
8. **Chat Messaging (`SellerApp.tsx` & `BuyerApp.tsx`)**:
   - Inputs: `artisanId`, `productId` (optional), `text`, `language`. Calls `POST /api/messages` and `POST /api/ai/translate`.

---

## 2. Complete Feature List

### 2.1 Implemented Frontend Features (Backed by Prototype API / Static Data)
- **Public Landing & Discovery:** Animated Pallet-style landing page, dark/light mode, newsletter signup, craft showcase.
- **Role-Based Workspaces:** Seller (Artisan), Buyer (B2B), and Admin consoles.
- **Product Catalog Management:** Create, list, filter, update, publish/unpublish, delete (with undo), and GeM JSON export preview.
- **Offline Listing Queue:** Queuing drafts in `localStorage` when offline and syncing to `POST /api/products` when online.
- **B2B RFQ & Negotiation Workflow:** Buyer submits inquiry -> Seller accepts/counters/declines -> Buyer accepts/counters -> Auto-generates `MarketplaceOrder` on acceptance.
- **Order Fulfillment Tracking:** Seller advances order status (`confirmed` -> `in_production` -> `shipped` -> `completed`).
- **Buyer-Artisan Messaging:** Thread-based messaging per artisan/organization with on-demand translation.
- **Bookmarks & Notifications:** Toggle saved products/artisans; view and mark artisan notifications as read.
- **Admin Console:** Aggregate metrics, cluster/category breakdowns, artisan verification toggle, product moderation toggle.
- **AI-Assisted Tools:** Image analysis, voice transcription, bilingual catalog generation, dynamic fair pricing with comparable items, buyer natural-language search, message translation, and TTS.

### 2.2 Suggested / Future Features (Not Yet Implemented on Frontend)
- Real JWT session persistence, password reset ("Forgot password?" currently shows a disabled notice), email verification via SMTP/provider, and server-side image/audio object storage (S3/Cloudinary instead of base64 data URLs in JSON).
- Real Government e-Marketplace (GeM) API integration (currently simulated JSON preview).
- Payment gateway & escrow payouts (currently no payment/checkout flow exists).

### 2.3 Missing Information & Assumptions
- **Auth Identity Model:** The frontend currently has `email` and `password` fields in `AuthViews.tsx`, plus `fullName` and `extraField` on signup, while `Artisan` and `BuyerProfile` in `src/types/index.ts` do **not** have `email`, `passwordHash`, or `userId` fields. **Assumption:** We introduce a core `users` table for authentication and link `artisans.user_id` and `buyer_profiles.user_id` (1:1).
- **Multi-Buyer Support:** Current `server.ts` stores a single global `buyerProfile` and global `savedProductIds`/`savedArtisanIds`. **Assumption:** In MySQL + Spring Boot, each authenticated buyer has their own `buyer_profiles` row, `saved_products`, `saved_artisans`, `inquiries`, `orders`, and `chat_messages` scoped by `user_id` / `buyer_id`.
- **Supplementary Static Products:** `BuyerApp.tsx` merges `DEMO_SUPPLEMENT_PRODUCTS` (`buyerData.ts`) on the client for extra category richness. **Assumption:** Seed those into the MySQL `products` table so all catalog data comes from the backend.
- **Image Storage:** Currently `StudioWizard` sends base64 strings or static `/src/assets/...` paths. **Assumption:** Backend stores image URLs (`VARCHAR(512)` or `MEDIUMTEXT` for base64 fallback during migration), and can later plug in S3/local file upload.

---

## 3. Backend Functional Requirements

### 3.1 Core Entities & Relationships
- `User` (1) <-> (0..1) `Artisan`
- `User` (1) <-> (0..1) `BuyerProfile`
- `User` (1) <-> (0..N) `RefreshToken`
- `Artisan` (1) -> (0..N) `Product`
- `Product` (1) -> (0..N) `ProductBullet` / `ProductTag` / `ProductMaterial` (or normalized/JSON columns)
- `BuyerProfile` (1) <-> (0..N) `Product` via `saved_products` (Many-to-Many)
- `BuyerProfile` (1) <-> (0..N) `Artisan` via `saved_artisans` (Many-to-Many)
- `Product` (1) -> (0..N) `BuyerInquiry` (and `BuyerProfile` (1) -> (0..N) `BuyerInquiry`)
- `BuyerInquiry` (1) -> (0..N) `QuotationEvent` (negotiation audit trail)
- `BuyerInquiry` (0..1) -> (0..1) `MarketplaceOrder`
- `Artisan` (1) & `BuyerProfile` (1) -> (0..N) `ChatMessage`
- `Artisan` (1) -> (0..N) `ArtisanNotification`
- `ComparableMarketItem` (reference market seed data for pricing engine)
- `NewsletterSubscriber` (standalone email list)
- `AIJob` (async/sync AI execution audit log)

### 3.2 Key Business Logic
1. **Fair Pricing Calculation:** Compute `baseFloorCost = rawMaterialCost + (laborHours * hourlyLaborRate) + packagingCost + transportCost`, apply `desiredMarginPct`, adjust by category demand trend from `comparable_market_items`, return `suggestedPrice`, `fairRangeMin` (-12%), `fairRangeMax` (+12%), and bulk discount tiers (e.g., 10+, 25+, 50+ units).
2. **Inquiry-to-Order State Machine:**
   - Inquiry starts as `NEW`.
   - Seller or Buyer can `COUNTER` (updates `counterPricePerUnit`, appends `QuotationEvent`).
   - Accepting (`ACCEPTED`) atomically updates inquiry status, appends `QuotationEvent`, and **creates a `MarketplaceOrder`** with generated `orderNumber` (e.g., `KS-ORD-<year>-<seq>`), `unitPrice = counterPricePerUnit ?? offeredPricePerUnit`, `totalAmount = quantity * unitPrice`, and status `CONFIRMED`; also creates an `ArtisanNotification`.
3. **Order Lifecycle:** Seller can advance order status strictly along `CONFIRMED -> IN_PRODUCTION -> SHIPPED -> COMPLETED`.
4. **Role & Ownership Enforcement:**
   - Sellers can only modify/delete their own `products`, respond to inquiries for their `artisanId`, and update their own `orders`.
   - Buyers can only create inquiries, respond to counter-offers on their own inquiries, manage their own `saved_products`/`saved_artisans`, and view their own orders/messages.
   - Admins can view `/api/admin/metrics`, verify/unverify artisans, and moderate/publish/unpublish any product.
5. **Validation & Error Handling:** Use `@Valid` with Bean Validation annotations (`@NotBlank`, `@Email`, `@Min`, `@Positive`, `@Size`) and a `@RestControllerAdvice` global exception handler returning consistent JSON:
   `{ "timestamp": "...", "status": 400, "error": "Bad Request", "message": "...", "fieldErrors": { ... } }`.

---

## 4. Authentication & Authorization System

Because the current frontend (`AuthViews.tsx`) only implements `email` and `password` (plus `fullName`, `extraField`, `accountRole` on signup) as a UI-only demo, the Spring Boot backend must implement real stateless authentication:

1. **Additional Auth Fields Needed:**
   - `role`: `SELLER | BUYER | ADMIN` (selected on signup/login).
   - `fullName`: Captured during registration (`AuthViews.tsx` already has this input).
   - `email`: Unique identifier (`UNIQUE` constraint in `users`, case-insensitive normalized to lowercase).
   - `passwordHash`: BCrypt (`BCryptPasswordEncoder`, strength 10-12). **Never store plain-text passwords.**
   - `enabled` / `emailVerified`: Boolean flags (`enabled = true`, `emailVerified` set after OTP/verification if enabled).
2. **Registration Flow (`POST /api/auth/register`):**
   - Validate `fullName`, `email` format, `password` (min 8 chars), `role` (`SELLER` or `BUYER` only—never allow self-registration as `ADMIN`), and optional `cluster`/`businessName`.
   - Check `userRepository.existsByEmailIgnoreCase(email)` -> return `409 Conflict` if taken.
   - Hash password with BCrypt, save `User`, and auto-create either an `Artisan` profile (if `SELLER`) or `BuyerProfile` (if `BUYER`) in the same `@Transactional` boundary.
   - Issue JWT Access Token + Refresh Token.
3. **Login Flow (`POST /api/auth/login`):**
   - Authenticate via `AuthenticationManager` (`email` + `password`).
   - Verify user is enabled; return `401 Unauthorized` on bad credentials.
   - Issue short-lived **JWT Access Token** (e.g., 15-30 min, signed HS256/RS256 with `sub = userId`, `email`, `role`) and long-lived **Refresh Token** (e.g., 7-30 days depending on `rememberMe`, stored hashed in `refresh_tokens` table).
4. **Refresh & Logout:**
   - `POST /api/auth/refresh`: Validates non-expired, non-revoked refresh token, rotates it, and issues a new access token.
   - `POST /api/auth/logout`: Revokes the refresh token in `refresh_tokens` (`revoked = true`).
5. **Protected Routes & Frontend Auth State:**
   - Public endpoints: `GET /api/health`, `POST /api/auth/**`, `POST /api/newsletter`, `GET /api/products` (published catalog), `GET /api/products/{id}`, `GET /api/artisans` (public directory).
   - Protected endpoints: All `/api/seller/**` or seller mutations (`POST/PATCH/DELETE /api/products/**`, `PATCH /api/orders/**`), buyer mutations (`POST /api/inquiries`, `POST /api/buyer/saved/**`, `PATCH /api/buyer/profile`), `/api/messages/**`, `/api/notifications/**`, `/api/ai/**`, and `/api/admin/**` (`ROLE_ADMIN` only).
   - Frontend stores `accessToken` in memory (or `localStorage` if `rememberMe` is checked) + `refreshToken` (or `HttpOnly` cookie), attaches `Authorization: Bearer <token>` on every `requestJson()` call, and clears state on `401` / logout.

---

## 5. Complete MySQL Database Design

### 5.1 ER Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o| ARTISANS : "has seller profile"
    USERS ||--o| BUYER_PROFILES : "has buyer profile"
    USERS ||--o{ REFRESH_TOKENS : "owns"
    ARTISANS ||--o{ PRODUCTS : "lists"
    ARTISANS ||--o{ ARTISAN_NOTIFICATIONS : "receives"
    PRODUCTS ||--o{ BUYER_INQUIRIES : "receives"
    BUYER_PROFILES ||--o{ BUYER_INQUIRIES : "submits"
    BUYER_INQUIRIES ||--o{ QUOTATION_EVENTS : "tracks"
    BUYER_INQUIRIES ||--o| MARKETPLACE_ORDERS : "converts to"
    ARTISANS ||--o{ MARKETPLACE_ORDERS : "fulfills"
    BUYER_PROFILES ||--o{ MARKETPLACE_ORDERS : "places"
    ARTISANS ||--o{ CHAT_MESSAGES : "participates"
    BUYER_PROFILES ||--o{ CHAT_MESSAGES : "participates"
    BUYER_PROFILES }o--o{ PRODUCTS : "saves via saved_products"
    BUYER_PROFILES }o--o{ ARTISANS : "saves via saved_artisans"
```

### 5.2 MySQL `CREATE TABLE` DDL

```sql
CREATE DATABASE IF NOT EXISTS kalasetu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kalasetu;

-- 1. Users (Authentication & Roles)
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(191) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('SELLER', 'BUYER', 'ADMIN') NOT NULL,
    preferred_language ENUM('en', 'hi', 'gu') NOT NULL DEFAULT 'en',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email)
);

-- 2. Refresh Tokens (JWT Rotation & Logout)
CREATE TABLE refresh_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_refresh_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Artisans (Seller Profiles)
CREATE TABLE artisans (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    cluster VARCHAR(120) NOT NULL,
    state VARCHAR(80) NOT NULL DEFAULT 'India',
    craft_focus ENUM('textile', 'pottery', 'metalwork', 'wood', 'jewelry') NOT NULL DEFAULT 'textile',
    phone_masked VARCHAR(32) NULL,
    preferred_language ENUM('en', 'hi', 'gu') NOT NULL DEFAULT 'hi',
    verified_gi BOOLEAN NOT NULL DEFAULT FALSE,
    verified_status ENUM('verified', 'pending', 'standard') NOT NULL DEFAULT 'pending',
    onboarded_at DATE NOT NULL DEFAULT (CURRENT_DATE),
    monthly_revenue DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    completed_orders INT NOT NULL DEFAULT 0,
    active_listings INT NOT NULL DEFAULT 0,
    production_capacity VARCHAR(120) NULL,
    bio TEXT NULL,
    avatar_url VARCHAR(512) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_artisans_user UNIQUE (user_id),
    CONSTRAINT fk_artisans_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Buyer Profiles (B2B Sourcing Accounts)
CREATE TABLE buyer_profiles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    business_name VARCHAR(160) NOT NULL,
    contact_person VARCHAR(120) NOT NULL,
    business_category VARCHAR(120) NULL,
    business_type ENUM('retailer', 'wholesaler', 'exporter', 'hospitality', 'institutional') NOT NULL DEFAULT 'retailer',
    location VARCHAR(160) NULL,
    preferred_categories JSON NULL,
    expected_monthly_qty VARCHAR(80) NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_buyers_user UNIQUE (user_id),
    CONSTRAINT fk_buyers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Products (Craft Listings)
CREATE TABLE products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(64) NOT NULL,
    artisan_id BIGINT NOT NULL,
    category ENUM('textile', 'pottery', 'metalwork', 'wood', 'jewelry') NOT NULL,
    image_url TEXT NOT NULL,
    original_image_url TEXT NULL,
    title_en VARCHAR(200) NOT NULL,
    title_hi VARCHAR(200) NOT NULL,
    description_en TEXT NULL,
    description_hi TEXT NULL,
    bullets_en JSON NULL,
    bullets_hi JSON NULL,
    tags JSON NULL,
    materials JSON NULL,
    color VARCHAR(64) NULL DEFAULT 'Natural',
    dimensions VARCHAR(120) NULL,
    weight VARCHAR(64) NULL,
    production_days INT NOT NULL DEFAULT 10,
    hsn_code VARCHAR(32) NULL,
    gem_category VARCHAR(160) NULL,
    raw_material_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    labor_hours DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
    hourly_labor_rate DECIMAL(8, 2) NOT NULL DEFAULT 60.00,
    packaging_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    transport_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    suggested_price DECIMAL(10, 2) NOT NULL,
    price_range_min DECIMAL(10, 2) NOT NULL,
    price_range_max DECIMAL(10, 2) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    moq INT NOT NULL DEFAULT 1,
    stock INT NOT NULL DEFAULT 5,
    in_stock BOOLEAN NOT NULL DEFAULT TRUE,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    moderated BOOLEAN NOT NULL DEFAULT TRUE,
    status ENUM('draft', 'published', 'out_of_stock') NOT NULL DEFAULT 'published',
    data_origin ENUM('live_gemini', 'simulated_seed') NOT NULL DEFAULT 'live_gemini',
    views INT NOT NULL DEFAULT 0,
    inquiries_count INT NOT NULL DEFAULT 0,
    voice_transcript TEXT NULL,
    source_language ENUM('en', 'hi', 'gu') NULL,
    pricing_reason TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_products_sku UNIQUE (sku),
    CONSTRAINT fk_products_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    INDEX idx_products_category_pub (category, published),
    INDEX idx_products_artisan (artisan_id)
);

-- 6. Buyer Saved Products (Many-to-Many)
CREATE TABLE saved_products (
    buyer_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (buyer_id, product_id),
    CONSTRAINT fk_saved_prod_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_prod_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 7. Buyer Saved Artisans (Many-to-Many)
CREATE TABLE saved_artisans (
    buyer_id BIGINT NOT NULL,
    artisan_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (buyer_id, artisan_id),
    CONSTRAINT fk_saved_art_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_art_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE
);

-- 8. Buyer Inquiries / RFQs
CREATE TABLE buyer_inquiries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    artisan_id BIGINT NOT NULL,
    buyer_id BIGINT NOT NULL,
    buyer_name VARCHAR(120) NOT NULL,
    organization VARCHAR(160) NOT NULL,
    buyer_type ENUM('b2b_retailer', 'exporter', 'government_gem', 'boutique') NOT NULL DEFAULT 'b2b_retailer',
    quantity INT NOT NULL,
    offered_price_per_unit DECIMAL(10, 2) NOT NULL,
    counter_price_per_unit DECIMAL(10, 2) NULL,
    delivery_location VARCHAR(160) NULL,
    required_by_date DATE NULL,
    production_timeline_days INT NULL,
    message TEXT NOT NULL,
    status ENUM('new', 'countered', 'accepted', 'declined') NOT NULL DEFAULT 'new',
    artisan_response TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_inq_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_inq_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    CONSTRAINT fk_inq_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE CASCADE
);

-- 9. Quotation Events (Negotiation Audit Trail)
CREATE TABLE quotation_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    inquiry_id BIGINT NOT NULL,
    actor ENUM('buyer', 'seller') NOT NULL,
    action VARCHAR(160) NOT NULL,
    price_per_unit DECIMAL(10, 2) NULL,
    note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_qevent_inquiry FOREIGN KEY (inquiry_id) REFERENCES buyer_inquiries(id) ON DELETE CASCADE
);

-- 10. Marketplace Orders
CREATE TABLE marketplace_orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL,
    inquiry_id BIGINT NULL,
    product_id BIGINT NOT NULL,
    artisan_id BIGINT NOT NULL,
    buyer_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    delivery_location VARCHAR(160) NOT NULL,
    status ENUM('confirmed', 'in_production', 'shipped', 'completed') NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_orders_number UNIQUE (order_number),
    CONSTRAINT uk_orders_inquiry UNIQUE (inquiry_id),
    CONSTRAINT fk_ord_inquiry FOREIGN KEY (inquiry_id) REFERENCES buyer_inquiries(id) ON DELETE SET NULL,
    CONSTRAINT fk_ord_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ord_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ord_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE RESTRICT
);

-- 11. Chat Messages
CREATE TABLE chat_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    thread_id VARCHAR(80) NOT NULL,
    artisan_id BIGINT NOT NULL,
    buyer_id BIGINT NOT NULL,
    product_id BIGINT NULL,
    sender_role ENUM('buyer', 'seller') NOT NULL,
    sender_name VARCHAR(120) NOT NULL,
    text TEXT NOT NULL,
    language ENUM('en', 'hi', 'gu') NOT NULL DEFAULT 'en',
    translated_text TEXT NULL,
    translated_lang ENUM('en', 'hi', 'gu') NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    INDEX idx_msg_thread (thread_id, created_at)
);

-- 12. Artisan Notifications
CREATE TABLE artisan_notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    artisan_id BIGINT NOT NULL,
    type ENUM('inquiry', 'order', 'tip', 'sync') NOT NULL,
    title_key VARCHAR(80) NOT NULL,
    messages JSON NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE
);

-- 13. Comparable Market Items (Pricing Benchmark Seed)
CREATE TABLE comparable_market_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    category ENUM('textile', 'pottery', 'metalwork', 'wood', 'jewelry') NOT NULL,
    origin VARCHAR(120) NOT NULL,
    material_keywords JSON NOT NULL,
    labor_hours DECIMAL(6, 2) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    channel VARCHAR(100) NOT NULL,
    demand_trend_pct DECIMAL(5, 2) NOT NULL DEFAULT 0.00
);

-- 14. Newsletter Subscribers
CREATE TABLE newsletter_subscribers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL,
    subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_newsletter_email UNIQUE (email)
);

-- 15. AI Jobs Log
CREATE TABLE ai_jobs (
    id VARCHAR(64) PRIMARY KEY,
    user_id BIGINT NULL,
    type ENUM('image_analysis', 'transcribe', 'catalog', 'pricing', 'tts', 'search', 'translate') NOT NULL,
    status ENUM('queued', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'queued',
    error_message TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_aijob_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
```

### 5.3 Sample `INSERT` Queries

```sql
INSERT INTO users (full_name, email, password_hash, role, preferred_language, email_verified)
VALUES
  ('Meera Devi', 'meera@varanasilooms.in', '$2a$12$exampleBCryptHashSeller12345678901234567890', 'SELLER', 'hi', TRUE),
  ('Ananya Verma', 'ananya@bazaarcollective.in', '$2a$12$exampleBCryptHashBuyer123456789012345678901', 'BUYER', 'en', TRUE),
  ('Cluster Admin', 'admin@kalasetu.in', '$2a$12$exampleBCryptHashAdmin123456789012345678901', 'ADMIN', 'en', TRUE);

INSERT INTO artisans (user_id, name, cluster, state, craft_focus, verified_gi, verified_status, production_capacity)
VALUES (1, 'Meera Devi', 'Varanasi Handloom Cluster', 'Uttar Pradesh', 'textile', TRUE, 'verified', '35 sarees / month');

INSERT INTO buyer_profiles (user_id, business_name, contact_person, business_category, business_type, location, expected_monthly_qty, verified)
VALUES (2, 'Bazaar Collective Sourcing', 'Ananya Verma', 'Handicrafts & Home Textiles', 'retailer', 'Mumbai, Maharashtra', '100 - 500 units', TRUE);
```

---

## 6. REST API Documentation

**Common Headers:**
- `Content-Type: application/json`
- `Authorization: Bearer <accessToken>` (required for all protected endpoints)

### 6.1 Authentication & Bootstrap
| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register Seller or Buyer + create profile | Public |
| `POST` | `/api/auth/login` | Authenticate with email & password, issue JWTs | Public |
| `POST` | `/api/auth/refresh` | Rotate refresh token & issue new access token | Public (Refresh Token) |
| `POST` | `/api/auth/logout` | Revoke refresh token | Authenticated |
| `GET` | `/api/auth/me` | Return current user + linked Artisan/Buyer profile | Authenticated |
| `GET` | `/api/bootstrap` | Return initial workspace data scoped to caller | Public/Optional Auth |

**Example: `POST /api/auth/register`**
- Request: `{ "fullName": "Meera Devi", "email": "meera@varanasilooms.in", "password": "Password@123", "role": "SELLER", "cluster": "Varanasi, Uttar Pradesh", "preferredLanguage": "hi" }`
- `201 Created`: `{ "accessToken": "eyJ...", "refreshToken": "eyJ...", "user": { "id": 1, "fullName": "Meera Devi", "email": "meera@varanasilooms.in", "role": "SELLER" }, "artisan": { ... } }`
- `409 Conflict`: `{ "status": 409, "error": "Conflict", "message": "An account with this email already exists." }`

**Example: `POST /api/auth/login`**
- Request: `{ "email": "meera@varanasilooms.in", "password": "Password@123", "rememberMe": true }`
- `200 OK`: `{ "accessToken": "eyJ...", "refreshToken": "eyJ...", "user": { "id": 1, "role": "SELLER", "fullName": "Meera Devi" } }`
- `401 Unauthorized`: `{ "status": 401, "error": "Unauthorized", "message": "Invalid email or password." }`

### 6.2 Artisans, Buyers & Bookmarks
| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/artisans` | List verified/all artisans for directory | Public |
| `PATCH` | `/api/artisans/{id}` | Update artisan bio, capacity, language, or (Admin) verification | `SELLER` (owner) / `ADMIN` |
| `PATCH` | `/api/buyer/profile` | Update buyer business profile | `BUYER` |
| `POST` | `/api/buyer/saved/products/{id}` | Toggle product bookmark, return `savedProductIds` | `BUYER` |
| `POST` | `/api/buyer/saved/artisans/{id}` | Toggle artisan bookmark, return `savedArtisanIds` | `BUYER` |
| `POST` | `/api/newsletter` | Subscribe email to newsletter | Public |

### 6.3 Products & GeM Export
| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Filter by `category`, `artisanId`, `publishedOnly`, `search` | Public |
| `GET` | `/api/products/{id}` | Fetch single product & increment view count | Public |
| `POST` | `/api/products` | Create new craft listing | `SELLER` |
| `PATCH` | `/api/products/{id}` | Update price/stock/publish/moderation | `SELLER` (owner) / `ADMIN` |
| `DELETE` | `/api/products/{id}` | Delete listing | `SELLER` (owner) / `ADMIN` |
| `GET` | `/api/products/{id}/gem-export` | Generate GeM-compliant JSON payload | `SELLER` (owner) / `ADMIN` |

### 6.4 Inquiries (RFQs), Orders, Messages & Notifications
| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/inquiries` | List inquiries for seller or buyer | `SELLER` / `BUYER` |
| `POST` | `/api/inquiries` | Submit bulk RFQ (`productId`, `quantity`, `offeredPricePerUnit`, `message`) | `BUYER` |
| `POST` | `/api/inquiries/{id}/respond` | Counter, accept (creates `MarketplaceOrder`), or decline | `SELLER` / `BUYER` |
| `GET` | `/api/orders` | List orders scoped to caller | `SELLER` / `BUYER` / `ADMIN` |
| `PATCH` | `/api/orders/{id}` | Advance order status (`confirmed` -> `completed`) | `SELLER` (owner) |
| `GET` | `/api/messages` | Fetch message threads (`?artisanId=`) | `SELLER` / `BUYER` |
| `POST` | `/api/messages` | Send chat message | `SELLER` / `BUYER` |
| `POST` | `/api/notifications/{id}/read` | Mark notification read | `SELLER` (owner) |

### 6.5 Admin & AI Endpoints
| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/metrics` | Aggregate cluster, category, revenue, order metrics | `ADMIN` |
| `POST` | `/api/ai/analyze-image` | Image quality feedback + recommended backdrop | `SELLER` |
| `POST` | `/api/ai/transcribe` | Speech-to-text voice note transcription | `SELLER` |
| `POST` | `/api/ai/catalog` | Bilingual (EN/HI) catalog + HSN + GeM category | `SELLER` |
| `POST` | `/api/ai/pricing` | Cost breakdown + comparables + bulk tiers | `SELLER` |
| `POST` | `/api/ai/buyer-search` | Natural-language intent parsing & product matching | `BUYER` / Public |
| `POST` | `/api/ai/translate` | Translate chat message to `en\|hi\|gu` | `SELLER` / `BUYER` |
| `POST` | `/api/ai/tts` | Text-to-speech audio synthesis | Authenticated |

---

## 7. Spring Boot Project Architecture

Recommended Maven/Gradle package layout under `com.kalasetu.api`:

- `config/` — `SecurityConfig`, `CorsConfig`, `JacksonConfig`, `WebClientConfig` (for Gemini HTTP calls), `OpenApiConfig`.
- `security/` — `JwtTokenProvider`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, `UserPrincipal` (`id`, `email`, `role`).
- `controller/` — Thin REST controllers (`AuthController`, `ProductController`, `InquiryController`, `OrderController`, `MessageController`, `ArtisanController`, `BuyerController`, `AdminController`, `AiController`, `BootstrapController`).
- `service/` — Business logic & `@Transactional` boundaries (`AuthService`, `ProductService`, `InquiryOrderService`, `PricingService`, `AdminMetricsService`, `GeminiAiService`).
- `repository/` — Spring Data JPA interfaces (`UserRepository`, `ArtisanRepository`, `BuyerProfileRepository`, `ProductRepository`, `BuyerInquiryRepository`, `MarketplaceOrderRepository`, `ChatMessageRepository`, `RefreshTokenRepository`, etc.).
- `entity/` — JPA `@Entity` classes mapped to the 15 MySQL tables with `@Enumerated(EnumType.STRING)` and audit timestamps.
- `dto/` — Immutable Java `record` request/response DTOs with Bean Validation (`@NotBlank`, `@Email`, `@Positive`, `@Min`).
- `exception/` — Custom exceptions (`ResourceNotFoundException`, `DuplicateEmailException`, `UnauthorizedActionException`) + `@RestControllerAdvice` `GlobalExceptionHandler`.

---

## 8. Frontend-Backend Integration Requirements

1. **API Client (`src/lib/api.ts`):**
   - Add `VITE_API_BASE_URL` (e.g., `http://localhost:8080`) for local Spring Boot development.
   - Update `requestJson()` to inject `Authorization: Bearer ${getAccessToken()}` and automatically retry once via `POST /api/auth/refresh` on `401`.
2. **CORS Configuration:**
   - Spring Boot `CorsConfig` must allow `http://localhost:3000` and `http://localhost:5173`, methods `GET, POST, PATCH, PUT, DELETE, OPTIONS`, and headers `Authorization, Content-Type`.
3. **Replace Demo Auth & Static Data:**
   - `AuthViews.tsx`: Replace local `DEMO_DEFAULTS` redirect in `handleAuthSubmit` with `api.login(...)` and `api.register(...)`.
   - `App.tsx`: Fetch `GET /api/auth/me` on mount if a token exists, then call `GET /api/bootstrap` (or scoped endpoints) to hydrate state.
   - `BuyerApp.tsx`: Remove client-side `DEMO_SUPPLEMENT_PRODUCTS` once those items are seeded in MySQL `products`.
4. **Loading & Error States:**
   - `App.tsx` already handles top-level `loading` and `loadError`; individual forms (`AuthViews`, `StudioWizard`, `PricingAssistantPage`, `BuyerApp` RFQ modal) should display `fieldErrors` returned by Spring Boot's `GlobalExceptionHandler`.

---

## 9. Development Roadmap (Implementation Order)

1. **Phase 1 — Project & Database Bootstrap:** Initialize Spring Boot 3 project (Web, JPA, Security, Validation, MySQL, Lombok), configure `application.yml`, run MySQL schema & seed data (`comparable_market_items`, initial admin/demo products).
2. **Phase 2 — Authentication & Security:** Implement `User`, `RefreshToken`, `BCryptPasswordEncoder`, `JwtTokenProvider`, `JwtAuthenticationFilter`, `AuthController` (`/register`, `/login`, `/refresh`, `/logout`, `/me`), and `CorsConfig`.
3. **Phase 3 — Core Profiles & Catalog CRUD:** Implement `Artisan`, `BuyerProfile`, `Product`, `SavedProduct`, `SavedArtisan`, `BootstrapController`, and `ProductController` (including `/gem-export`).
4. **Phase 4 — B2B Negotiation, Orders & Messaging:** Implement `BuyerInquiry`, `QuotationEvent`, `MarketplaceOrder` state machine, `ChatMessage`, and `ArtisanNotification`.
5. **Phase 5 — Admin Console & Pricing Engine:** Implement `PricingService` (with `comparable_market_items`) and `AdminController` (`/api/admin/metrics`).
6. **Phase 6 — AI Service Proxy & Frontend Integration:** Port `server/aiServices.ts` Gemini calls to `GeminiAiService` in Spring Boot, wire `src/lib/api.ts` + `AuthViews.tsx` to JWT auth, and run end-to-end verification.
