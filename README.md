# MacroLens

A web and mobile-installable (PWA) calorie, macronutrient, and hydration tracker built with Vanilla JavaScript, Vercel Serverless Functions, Neon Serverless PostgreSQL, Google Gemini AI, and Open Food Facts.

**Live App:** [https://caltrack-amber.vercel.app](https://caltrack-amber.vercel.app)

## Team & Contributors

- **Samiul Hoque Chowdhury** `[232-115-368]`
- **Farhan Ahmed** `[232-115-349]`
- **Rokshana Islam Roita** `[222-115-077]`

Department of Computer Science & Engineering, Metropolitan University, Sylhet.

---

## Features

- **5 Ways to Log Meals:**
  - **Describe:** Natural language meal parsing (e.g., *"2 boiled eggs, 1 cup steamed rice, and dal"*).
  - **Search & My Meals:** Curated catalog of 45 Bangladeshi, South Asian, and everyday foods (standardized in `English (Bangla)` format) plus live Open Food Facts search and one-tap **My Meals** presets.
  - **Photo & Nutrition Label OCR:** Snap a food photo or switch to **Nutrition Label** mode to read packaged nutrition facts directly, with tap-to-zoom full photo inspection.
  - **Barcode Scanner:** Camera and manual UPC/EAN lookup via Open Food Facts with per-serving and per-100g scaling.
  - **Manual Entry:** Direct gram and macro entry.
- **Full Food Diary Control:** 7-day interactive date strip, per-meal calorie and macro totals, inline editing of any logged food item, and one-tap **Copy Yesterday** logging.
- **Personalized Targets & Adaptive Calories:** Unified nutrition engine (`js/nutrition.js`) for BMR, TDEE, protein/carbs/fat splits, hydration (`ml`), fiber, sugar, and sodium supporting metric (`kg`, `cm`) and imperial (`lbs`, `ft/in`) units. Includes an **Adaptive Calorie Target** that recalculates your daily budget from real 7+ day intake and weight trends.
- **Hydration & Micronutrients:** Quick-add water controls (`+250ml`, `+500ml`, `+750ml`, custom, reset) and daily fiber, sugar, and sodium tracking.
- **AI Nutrition Coach:** Context-aware coaching backed by persistent multi-thread conversation history and DOMPurify-sanitized responses.
- **Analytics, Streaks & Editorial Reports:** Interactive `Chart.js` calorie and weight trend charts (7-day and 30-day), streak tracking, 12 achievement badges, CSV export, and a single-page editorial PDF progress report (`jsPDF`) with vector 7-day calorie/hydration bar charts and macro balance breakdowns.
- **Cross-Device & PWA Ready:** Responsive layouts for desktop, iPad (2-column tablet grid), iPhone, and Android with safe-area support, virtual keyboard handling, light/dark theme toggle, and Home Screen installation (`manifest.json` + PNG app icons).
- **Conflict-Tolerant Cloud Sync:** Offline-first `localStorage` persistence with incremental per-record sync to Neon PostgreSQL (`js/sync-merge.js`, `/api/data/sync`), using `updated_at` versioning, tombstone deletions, and monotonic achievement merges.

---

## Tech Stack

- **Frontend:** Vanilla JavaScript (ES2022), HTML5, CSS3 (`Plus Jakarta Sans`), Chart.js, Lucide Icons, DOMPurify, jsPDF + jsPDF-AutoTable
- **Backend:** Vercel Serverless Functions (Node.js)
- **Database:** Neon Serverless PostgreSQL (`pg` over SSL, auto-scales to zero when idle)
- **External APIs:** Google Gemini Flash API (auto-fallback chain via `/api/gemini`), Open Food Facts API v2
- **Testing & Quality:** Vitest (`jsdom`), ESLint, Playwright + Axe Accessibility, Grafana k6

---

## Security Architecture

- **Server-Side Sessions (`api/_lib/auth.js`):** Sign-up and sign-in create a database-backed session row in PostgreSQL (`sessions`) and issue a signed, expiring (`7d`) `HS256` JWT in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie (`caltrack_session`).
- **Strict Access Control:** Protected endpoints (`/api/data/sync`, `/api/data/reset`, `/api/gemini`) derive `userId` strictly from the verified session cookie and revoke sessions server-side on logout.
- **XSS & CSP Hardening:** Dynamic UI rendering uses `textContent` and DOM builders; AI coach output is sanitized with `DOMPurify`. `vercel.json` enforces Content Security Policy headers, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`.
- **Gemini Proxy Protection (`api/gemini.js`):** Requires an authenticated session (`401`), enforces a PostgreSQL-backed per-user rate limit (`429`), caps payloads at 2 MB (`413`), validates image MIME types and turn limits (`400`), and passes the API key via the `x-goog-api-key` header.

---

## Install on iPhone, iPad, or Android

MacroLens works as a standalone full-screen app with no App Store download required:

- **iPhone / iPad:** Open [https://caltrack-amber.vercel.app](https://caltrack-amber.vercel.app) in **Safari** -> tap **Share** -> **Add to Home Screen**.
- **Android:** Open [https://caltrack-amber.vercel.app](https://caltrack-amber.vercel.app) in **Chrome** -> tap the menu (`⋮`) -> **Add to Home screen** / **Install app**.

---

## Local Setup & Commands

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   Required variables:
   - `DATABASE_URL` (PostgreSQL connection string, e.g., Neon)
   - `GEMINI_API_KEY` (Google AI Studio API key)
   - `SESSION_SECRET` (64+ character hex string for JWT signing)

   Optional overrides:
   - `GEMINI_MODEL` (primary Gemini model ID)
   - `GEMINI_FALLBACK_MODELS` (comma-separated fallback model IDs)

3. **Run database schema migration:**
   ```bash
   npm run migrate
   ```
   Applies [`migrations/001_schema.sql`](migrations/001_schema.sql) idempotently.

4. **Run linter and unit tests:**
   ```bash
   npm run lint
   npm test
   ```

5. **Run multi-browser E2E and accessibility checks:**
   ```bash
   npm run test:e2e
   ```

---

## Verification Summary

| Check | Tool | Result |
| :--- | :--- | :--- |
| **Linting** | `npx eslint . --max-warnings 0` | 0 errors, 0 warnings |
| **Unit & Regression Tests** | `npx vitest run` | 25 / 25 passed across 5 test files |
| **Multi-Device Responsive QA** | Playwright (`360px`, `390px`, `412px`, `820px`, `1024px`) | 0 horizontal overflow, 0 console errors |
| **Accessibility** | Playwright + `@axe-core/playwright` | 0 critical/serious WCAG 2.1 AA violations |

---

## License

Licensed under the [MIT License](LICENSE).
