# KalaSetu — Multi-Role Accounts & Self-Dealing Protection

## Business Rules
1. **One email, two roles:** A single normalized email maps to **one** `users` row and **one** BCrypt password. Assigned roles live in `user_roles (user_id, role)` with a unique `(user_id, role)` constraint. Each role gets at most one profile (`artisans.user_id` and `buyer_profiles.user_id` are unique).
2. **No direct role switching:** Every session (access JWT `"role"` claim + HttpOnly `kalasetu_refresh_token` cookie row in `refresh_tokens.active_role`) is bound to **exactly one** active role chosen at login. `POST /api/auth/role` has been removed. To use the other role, the user logs out and signs in again with the other role selected.
3. **No self-dealing:** Server-side `SelfDealingPolicy` compares `user_id` values so a dual-role user cannot send an RFQ, respond/create an order, message, or bookmark their own artisan/product records (`403 SELF_DEALING_NOT_ALLOWED`).
4. **Safe role addition:** Adding a second role via email registration sends an `ADD_ROLE` OTP (10-minute expiry, BCrypt-hashed, max 5 attempts, `pending_role` bound in DB). Existing passwords are **never** overwritten or accepted as proof of identity during registration.
5. **No public `ADMIN`:** `ADMIN` is rejected on register, login, OTP verify, Google OAuth cookie filter, and `RoleService.addRole`.

---

## Schema Strategy
Uses Hibernate **`spring.jpa.hibernate.ddl-auto=update`** (no Flyway, no `schema.sql`), plus:
- `UserRoleMigrationRunner` — idempotently copies legacy `users.role` into `user_roles` on startup.
- Reference SQL script: [migration_user_roles.sql](backend/src/main/resources/db/migration_user_roles.sql).
- Legacy `users.role` column is retained as a `@Deprecated` primary role (no columns dropped or renamed).

---

## Flow Diagram

```mermaid
flowchart TD
    A["Create Account Form\n(fullName, email, password, role)"] --> B{"Email exists?"}
    B -- No --> C["Insert users row\nSend REGISTER_VERIFY OTP\n(pending_role = role)"]
    C --> D["POST /api/auth/otp/verify\nAssign role + create profile\nIssue JWT + refresh cookie"]
    B -- Yes, verified --> E{"Already has role?"}
    E -- Yes --> F["409 Conflict\nShow Sign in link"]
    E -- No --> G["Keep existing password!\nSend ADD_ROLE OTP (10 min)\nReturn 200 ADD_ROLE_OTP_SENT\n(masked email)"]
    G --> H["POST /api/auth/otp/verify\nUse DB pending_role (ignore client)\nAdd role + create profile\nIssue JWT bound to new role"]

    L["Sign In Form\n(email, password, role)"] --> M{"Password valid?"}
    M -- No --> N["401 Invalid credentials"]
    M -- Yes --> O{"Has selected role?"}
    O -- No --> P["403 ROLE_NOT_ADDED\nUI opens Create Account\nwith role & email prefilled"]
    O -- Yes --> Q["Issue JWT + refresh cookie\nbound strictly to activeRole"]

    G2["Continue with Google\n(?role=seller|buyer cookie)"] --> G3{"Verified email exists?"}
    G3 -- No --> G4["Create 1 users row\nAdd role + profile\nIssue one-time code(userId, role)"]
    G3 -- Yes --> G5["Link Google sub\nAdd role if missing (no OTP)\nIssue one-time code(userId, role)"]
    G4 --> G6["POST /api/auth/oauth2/exchange\nIssue JWT + refresh cookie"]
    G5 --> G6
```

---

## Changed Endpoints & `curl` Examples

### 1. `POST /api/auth/register`
- New email → `201 Created` (`REGISTER_OTP_SENT`)
- Existing verified email, missing role → `200 OK` (`ADD_ROLE_OTP_SENT`, masked email, password untouched)
- Existing verified email, same role → `409 Conflict`
```bash
curl -i -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Meera Devi","email":"meera@example.com","password":"Password123!","role":"BUYER"}'
```

### 2. `POST /api/auth/otp/verify`
- Binds role from `email_otps.pending_role` (client `role` is ignored for `ADD_ROLE`), sets HttpOnly `kalasetu_refresh_token` cookie.
```bash
curl -i -c cookies.txt -X POST http://localhost:8080/api/auth/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"email":"meera@example.com","otp":"123456"}'
```

### 3. `POST /api/auth/login`
- Validates single password + checks `user_roles`. Missing role returns `403 { "code": "ROLE_NOT_ADDED" }`.
```bash
curl -i -c cookies.txt -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"meera@example.com","password":"Password123!","role":"BUYER"}'
```

### 4. `POST /api/auth/refresh`
- Rotates the refresh token cookie and issues a new access JWT with the **exact same `active_role`**.
```bash
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:8080/api/auth/refresh
```

### 5. `POST /api/auth/logout`
- Revokes **only** the refresh token presented in this session cookie and clears the cookie.
```bash
curl -i -b cookies.txt -X POST http://localhost:8080/api/auth/logout
```

### 6. `GET /api/auth/me`
- Returns `{ id, fullName, email, activeRole, availableRoles[], ... }`.

### 7. Self-Dealing Protected Endpoints (`403 SELF_DEALING_NOT_ALLOWED`)
- `POST /api/inquiries`
- `POST /api/inquiries/{id}/respond` (buyer + defensive seller check + final transactional order creation check)
- `POST /api/messages` and `POST /api/seller/messages`
- `POST /api/buyer/saved/products/{id}` and `POST /api/buyer/saved/artisans/{id}`
- `GET /api/products` and `POST /api/ai/buyer-search` exclude the caller's own products when acting as `BUYER`
- `GET /api/products/{id}` remains read-only and returns `isOwnProduct: true` for own items

*(Removed: `POST /api/auth/role` — no direct role-switching endpoint.)*

---

## Manual QA Checklist
- [ ] Register as `SELLER` → verify OTP → register same email as `BUYER` → `200 ADD_ROLE_OTP_SENT` → verify OTP → confirm 1 `users` row, 2 `user_roles` rows, 1 `artisans` row, 1 `buyer_profiles` row.
- [ ] Log in as `BUYER` before adding it → modal shows `ROLE_NOT_ADDED` + `Create Buyer account` button with email prefilled.
- [ ] Header profile menu shows active role badge only (no switch button) and hints about the other role.
- [ ] Seller sidebar has no `Switch to Buyer` button.
- [ ] Dual-role user viewing own product at `/buyer/products/{id}` sees `"This is your own product"` with Save/Quote/Message hidden.
- [ ] Dual-role user can still inquire, message, and save another seller's product.
- [ ] Opening `/seller/dashboard` while active as `BUYER` redirects to `/buyer/dashboard` (and vice versa).
- [ ] Logging out in Tab 1 clears state and logs out Tab 2.
- [ ] Google Sign-In with an existing email and a new role adds the role without duplicating the user.

---

## Known Limit
A person could still register a **different email address** to trade with themselves. Server-side cross-account detection (matching phone number, GST/business ID, payment details, or device fingerprint) is out of scope; the current implementation blocks **same-account (`user_id`) self-dealing** only.
