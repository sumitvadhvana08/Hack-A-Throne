# KalaSetu Buyer-Side API Reference (`BUYER_API.md`)

All protected endpoints require `Authorization: Bearer <BUYER_JWT>`. Buyer identity is always resolved from the JWT (`SecurityContext`), never from request parameters or body fields.

---

## 1. Public Catalog & Artisans

| Method | Endpoint | Auth | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service status |
| `GET` | `/api/categories` | Public | Published + moderated product counts per `CraftCategory` |
| `GET` | `/api/artisans` | Public | Artisan directory |
| `GET` | `/api/artisans/{id}` | Public | Single artisan profile |
| `GET` | `/api/products` | Public | Query params: `category`, `artisanId`, `search`, `minPrice`, `maxPrice`, `maxMoq`, `sort` (`newest\|price_asc\|price_desc\|moq_asc\|popular`), `page`, `size` |
| `GET` | `/api/products/{id}` | Public | Returns `{ product, artisan }` and atomically increments `views` |
| `POST` | `/api/newsletter` | Public | Subscribe email |

## 2. Buyer Profile & Bookmarks (`ROLE_BUYER`)

| Method | Endpoint | Body / Response |
| :--- | :--- | :--- |
| `GET` | `/api/buyer/profile` | Returns `{ buyerProfile }` |
| `PATCH` | `/api/buyer/profile` | `{ businessName, contactPerson, businessCategory, businessType, location, preferredCategories, expectedMonthlyQty }` |
| `GET` | `/api/buyer/me/summary` | `{ savedProductsCount, savedArtisansCount, savedItemsCount, openRfqsCount, activeOrdersCount, unreadMessagesCount }` |
| `GET` | `/api/buyer/saved` | `{ savedProducts, savedArtisans, savedProductIds, savedArtisanIds }` |
| `POST` | `/api/buyer/saved/products/{id}` | Toggle bookmark; returns `{ savedProductIds }` |
| `POST` | `/api/buyer/saved/artisans/{id}` | Toggle bookmark; returns `{ savedArtisanIds }` |

## 3. RFQs, Quotations & Orders (`ROLE_BUYER`)

| Method | Endpoint | Notes |
| :--- | :--- | :--- |
| `POST` | `/api/inquiries` | `{ productId, quantity, offeredPricePerUnit, deliveryLocation, requiredByDate, buyerType, message }`. Validates `published` & `quantity >= MOQ`. |
| `GET` | `/api/inquiries?status=` | Buyer's own RFQs only (newest first) |
| `GET` | `/api/inquiries/{id}` | Single RFQ with `history` timeline (`403` if another buyer's) |
| `POST` | `/api/inquiries/{id}/respond` | `{ action: "ACCEPT"\|"COUNTER"\|"DECLINE", counterPricePerUnit, productionTimelineDays, note }`. Only valid when `status = "countered"` (`409` otherwise). `ACCEPT` creates one `MarketplaceOrder` atomically. |
| `GET` | `/api/orders` | Buyer's own orders (read-only) |
| `GET` | `/api/orders/{id}` | Single order (`403` if another buyer's) |
| `POST` | `/api/dev/inquiries/{id}/seller-counter` | **`@Profile("dev")` only** — simulates seller counter-offer for testing |

## 4. Buyer Messaging (`ROLE_BUYER`)

| Method | Endpoint | Notes |
| :--- | :--- | :--- |
| `GET` | `/api/messages/threads` | Buyer's threads with `lastMessage` and `unreadCount` |
| `GET` | `/api/messages?artisanId={id}&page=0&size=50` | Paginated buyer-artisan messages (HTML-escaped output) |
| `POST` | `/api/messages` | `{ artisanId, productId?, text (1..2000), language (en\|hi\|gu) }`. `threadId` derived server-side. |
| `POST` | `/api/messages/read` | `{ artisanId }` — marks seller replies read |

## 5. Buyer AI Endpoints (Authenticated, 20 req/min rate limit)

| Method | Endpoint | Body |
| :--- | :--- | :--- |
| `POST` | `/api/ai/buyer-search` | `{ query }` (<= 300 chars) -> structured filters + `matchedProductIds` |
| `POST` | `/api/ai/translate` | `{ text (<= 2000 chars), targetLanguage (en\|hi\|gu) }` |

---

## Manual QA Checklist (Frontend)
- [ ] Log in as a Buyer via Email OTP or Google OAuth2 → confirm **Log in / Sign up** are hidden and profile menu shows on Landing & Buyer pages.
- [ ] Refresh browser → confirm profile menu stays visible (no flicker/flash of **Log in / Sign up**).
- [ ] Open `/buyer/dashboard` in a second tab, click **Logout** in Tab 1 → confirm both tabs log out cleanly.
- [ ] Edit Buyer profile → confirm changes persist across refresh and invalid inputs display `fieldErrors`.
- [ ] Bookmark a product & artisan → confirm `/buyer/saved` reflects both after refresh.
- [ ] Submit RFQ (`quantity >= MOQ`), run dev seller-counter endpoint, accept counter → confirm single order appears under `/buyer/orders` and second accept returns `409 Conflict`.

---

## What Is Real vs. Dev-Seeded vs. Pending Seller Side
- **Real (MySQL + Spring Security + JWT):** Email OTP, Google OAuth2 (single-use code exchange), `users`, `email_otps`, `buyer_profiles`, `products`, `artisans`, `saved_products`, `saved_artisans`, `buyer_inquiries`, `quotation_events`, `marketplace_orders`, `chat_messages`, `ai_jobs`, role & ownership enforcement.
- **Dev-Seeded (`@Profile("dev")`):** `DevDataSeeder` (6 artisans, 6 products), `DevInquiryController` (`/api/dev/inquiries/{id}/seller-counter`), `comparable_market_items` in `schema.sql`, and deterministic fallback in `DefaultBuyerAiService` when `GEMINI_API_KEY` is absent.
- **Pending Seller Side:** Dedicated `ROLE_SELLER` route guards for seller product CRUD, seller RFQ response UI endpoint, seller order status advancement, and live Gemini HTTP adapter implementing `BuyerAiService`.
