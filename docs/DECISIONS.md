# DECISIONS.md — Tatari

Owner: Joseph James. This file records the decisions made while building, with reasoning.
Rule from the master prompt: "Ask before big assumptions, otherwise decide, document the decision, and keep building."

## Stack decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 App Router + TypeScript strict | One runtime for UI + API + server actions; best Vercel integration; strict typing enforced via `tsc --noEmit`. |
| Styling | Tailwind CSS 4 (CSS-first tokens) + hand-styled primitives | CSS variables power dark/light theming; `@theme inline` maps tokens to utilities; Radix primitives (accordion, tabs, dialog) for accessibility; restyled to the Tatari identity rather than a stock look. |
| Animation | Framer Motion + Lenis | Framer Motion covers reveals/transitions with `useScroll` sunrise backdrop; Lenis gives smooth scrolling. GSAP+ScrollTrigger was considered but motion covers our pinned/scroll-linked needs with a smaller API surface. All effects respect `prefers-reduced-motion` and Save-Data. |
| Database | Prisma 6 + PostgreSQL (Neon/Supabase/Vercel Postgres in prod) | Spec-mandated relational model; `prisma db push` adopted for v0.1 first-run setup, migrations adopted before scale. |
| Auth | Credentials (username/email/phone + password) with scrypt, DB-backed opaque sessions in httpOnly cookies | `node:crypto` scrypt avoids native build deps; tokens are stored hashed (SHA-256); phone OTP is designed (flag `otp_login`) but OFF until an SMS provider is verified — we don't simulate OTP delivery. |
| i18n | Custom lightweight provider + cookie, dictionaries `en.ts`/`am.ts` with deep fallback | next-intl was considered; a [locale] segment multiplies route complexity for v0.1. The provider is a single client context + server helper (`getLocale`, `getDictionary`), switcher reloads with the cookie. Structure is ready to swap to next-intl later without touching page content. |
| API | Server actions for app mutations; REST at `/api/v1/leads`, `/api/ai/chat`, `/api/health` | Actions keep types end-to-end and reduce client boilerplate; REST exists where third parties/webhooks will integrate. Error shape `{ error: { code, message, details } }`. OpenAPI generation is planned with the payments webhooks milestone. |
| Rate limiting | In-memory sliding window (`src/lib/rate-limit.ts`) | Zero-dependency and works on a single instance. Limitation documented: multi-instance deployments need a shared store (Upstash/Vercel KV) before scale. |
| Matching | Rule-based `MatchingStrategy` class with explainable reasons | Deterministic, auditable, cheap. An AI strategy can be injected via `setMatchingStrategy()` without touching callers. Disclaimer rendered wherever scores show. |
| Fonts | Self-hosted woff2 (Space Grotesk display, Inter body, Noto Sans Ethiopic) with `unicode-range` via generated `src/app/fonts.css` | Spec requires self-hosting + subsetting; generated from Google css2 responses to keep exact unicode-ranges (critical for mixed Amharic/Latin). `font-display: swap`. |
| Icons | lucide-react (2px rounded stroke) | Consistent with the custom line-icon direction. |

## Product-honesty decisions

- **Demo data:** `SEED_DEMO_DATA=true` seeds sample workers/jobs flagged `isSample`, rendered with a red "Sample" badge and an explanatory banner. Off by default; never in production.
- **Payments:** `getPaymentProviderNames()` documents `planned: [Telebirr, Chapa]`, `connected: false`. Completion of bookings records a console ledger entry explicitly marked `manual-unconfirmed`. The pricing page states payments aren't connected.
- **AI assistant:** rule-based retrieval over the platform's own help/FAQ content; every response carries an honest label + escalation to `/contact`. When `AI_PROVIDER` is set, the server route is the only place a key is ever used.
- **Admin self-approval:** the verification desk blocks reviewing your own request; role changes can't touch Super Admins; suspension deletes sessions.
- **Email/SMS:** `NotificationChannel` interfaces with a `log` provider — nothing silently disappears, nothing pretends to be delivered.

## Known limitations (tracked in ROADMAP.md)

1. In-memory rate limiting (single-instance).
2. No committed Prisma migrations yet (`db push` workflow; migrate before scale).
3. Uploads (photos/ID documents) await the storage adapter — verification desk shows a placeholder note instead of pretending.
4. Realtime messaging awaits the realtime provider decision (Supabase Realtime vs SSE).
5. Amharic copy needs a native-speaker proofread pass before launch (flagged in BRAND.md).
6. Legal pages are templates flagged "review by a qualified Ethiopian lawyer before launch".
7. Lighthouse CI, Vitest and Playwright suites are specified in docs/TESTING_STRATEGY.md and are the next hardening step.
