<div align="center">

# TATARI (ታታሪ)

**Your skill is your strength.** — ችሎታዎ ጥንካሬዎ ነው።

The unified skilled-workforce and services marketplace of Ethiopia, starting in Addis Ababa.

Workers register **free forever**. Employers hire verified talent. Customers book trusted professionals.

**Designed & developed by Joseph James**

</div>

---

## What's inside

| Area | Routes | Status |
| --- | --- | --- |
| Marketing site (bilingual EN/አማ) | `/`, `/workers`, `/business`, `/services`, `/about`, `/pricing`, `/trust`, `/partners`, `/contact`, `/help`, `/stories`, legal pages | Done |
| Browse (URL-synced filters, pagination) | `/browse/jobs`, `/browse/professionals` | Done |
| Worker app | `/app/worker` (dashboard, matching with "Why this match", applications, bookings, alerts, profile, Work Passport toggle) | Done |
| Business app | `/app/business` (post jobs, applicant pipeline applied→hired, verification, company settings) | Done |
| Customer app | `/app/customer` (service requests, quotes, bookings, completion confirmation, reviews) | Done |
| Tatari Agents | `/app/agent` (assisted registration with audit-logged consent) | Done |
| Admin panel | `/admin` (KPI dashboard, users, verification queue, moderation, content, leads, fees/flags, audit log) — **stealth-gated**: `/admin` is a real 404 unless you first visit `/#<ADMIN_GATE_HASH>` | Done |
| Honest systems | Payments (manual recording, no fake success), AI assistant (rule-based until LLM key), SMS/email (log channel) | Interfaces + honest states |
| Brand system | Signature "Rising Beam" logo (`<LogoMark/>`, `<LogoFull/>`, `<LogoStacked/>`), 3 concepts at `/brand-preview`, full guidelines in `docs/BRAND_GUIDELINES.md` | Done |
| Icon system | favicon.ico + theme-aware `icon.svg` + apple-touch + PWA 192/512 + maskable + mstile + iOS splashes — all generated from one SVG via `npm run icons:generate` | Done |
| Phone experience | glass bottom nav, cinematic menu overlay, bottom sheets, sticky CTAs, haptics, Lite mode, one-handed mode, OLED true-black theme, Web Share, network chip, install onboarding | Done |
| i18n | Full EN/አማርኛ parity (583/583 keys, `scripts/i18n-parity.mjs`); browser machine translation disabled in favor of the native switcher | Done |

## Tech stack

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Prisma 6 + PostgreSQL · Framer Motion + Lenis · self-hosted fonts (Space Grotesk, Inter, Noto Sans Ethiopic) · RBAC enforced server-side · Zod validation · audit logging.

Full decisions and reasoning: [`docs/DECISIONS.md`](docs/DECISIONS.md). Phase 0 planning documents live in [`docs/`](docs/).

## Setup in under 10 commands

```bash
# 1. install
npm install

# 2. configure environment
cp .env.example .env            # then edit DATABASE_URL + SESSION_SECRET

# 3. create the schema (first run; migrations adopted later)
npx prisma db push

# 4. seed real taxonomy + Addis Ababa locations + fees + your Super Admin
npm run db:seed

# 5. run
npm run dev                     # http://localhost:3000
```

Super Admin defaults come from env: `ADMIN_USERNAME` (default `admin`) and `ADMIN_PASSWORD` (default `admin_password`). **Change the password before any public launch.**

Optional: set `SEED_DEMO_DATA=true` to seed clearly-labeled sample listings (off in production — never presented as real).

### Local Postgres without Docker/root

```bash
npm install -D embedded-postgres @embedded-postgres/linux-x64
node scripts/dev-db.mjs          # embedded Postgres on 127.0.0.1:5433
```

## Deploy on Vercel

1. Push this repo to GitHub.
2. [vercel.com/new](https://vercel.com/new) → import the repo.
3. Create a free Postgres (Neon / Supabase / Vercel Postgres).
4. Set env vars: `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `APP_URL`.
5. From your machine, against the production DB:
   ```bash
   DATABASE_URL="<prod-url>" npx prisma db push
   DATABASE_URL="<prod-url>" ADMIN_USERNAME=... ADMIN_PASSWORD=... npm run db:seed
   ```
6. Deploy. Verify `GET /api/health`, log in at `/login`, open `/admin`.

Full runbook: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Non-negotiables honored in code

- **No fake data presented as real.** Empty states say "be the first"; sample content only behind `SEED_DEMO_DATA`, flagged `isSample` and labeled in the UI.
- **No dead buttons.** Every control routes to a working page, action or an honest "not yet connected" state.
- **No simulated payments.** The `PaymentProvider` interface exists; no provider is connected; nothing shows fake success.
- **No guaranteed matches.** Every match display carries the disclaimer and a "Why this match" panel.
- **Secrets server-side.** Keys live in env only; `.env*` is gitignored.

## License & credit

© 2026 Tatari. All rights reserved. Designed & developed by **Joseph James**.
Legal templates are drafts — review by a qualified Ethiopian lawyer before launch.
