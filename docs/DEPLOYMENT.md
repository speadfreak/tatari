# TATARI — Deployment

Target: Vercel + managed PostgreSQL. First setup uses `npx prisma db push` + `npm run db:seed`; Prisma migrations are adopted later once the schema stabilizes.

## 1. Step-by-step (first production deploy)

1. **Push to GitHub** — repository containing the app, `prisma/schema.prisma`, and this docs set.
2. **Import in Vercel** — go to vercel.com/new, import the repo. Framework auto-detects Next.js; no build overrides needed. Deploy once without env vars to confirm the build gate.
3. **Create managed Postgres** — free tier of Neon, Supabase, or Vercel Postgres. Copy the connection string (with `?sslmode=require` and pooled endpoint where offered).
4. **Set environment variables** in Vercel → Project → Settings → Environment Variables:

   | Variable | Purpose |
   |---|---|
   | `DATABASE_URL` | Postgres connection string (server-side only) |
   | `SESSION_SECRET` | ≥32 random bytes (`openssl rand -base64 32`) |
   | `ADMIN_GATE_HASH` | **Stealth admin gate secret.** `/admin` is a genuine 404 unless the visitor first visits `/#<ADMIN_GATE_HASH>` (e.g. `/#jj2727/admin`). Keep this value private; never reuse the default in production. |
   | `ADMIN_USERNAME` / `ADMIN_PASSWORD` | First Super Admin credentials (change the password after first login) |
   | `SEED_DEMO_DATA` | `false` in production — non-negotiable |
   | `AI_PROVIDER` | `none` (default) until an LLM key is verified |
   | `EMAIL_PROVIDER` / `SMTP_URL` | Email adapter (pending provider) |
   | `SMS_PROVIDER` | `none` until an SMS provider is verified (OTP stays honest-pending) |
   | `STORAGE_PROVIDER` / storage keys | Private bucket for ID documents |
   | `PAYMENT_PROVIDER` | `none` until merchant + regulatory verification |
   | Feature flags | e.g., `FEATURE_MATCHING=true`, `FEATURE_AI_CHAT=true`, `FEATURE_REFERRALS=false` |

5. **Initialize the production database from your local machine** (Vercel builds don't run seeds):

   ```bash
   DATABASE_URL="<prod connection string>" npx prisma db push
   DATABASE_URL="<prod connection string>" npm run db:seed
   ```

   The seed writes only: 15 categories (EN/AM), 11 Addis Ababa sub-cities, platform settings, feature flags, and the Super Admin. Nothing else — no demo rows in production.

6. **Verify health** — open `/api/health`; expect `{ "status": "ok", "db": "ok" }`.
7. **Verify admin (stealth gate)** — `/admin` must return 404 first. Then visit `https://your-domain/#<ADMIN_GATE_HASH>`; the gate cookie unlocks `/admin` for 12h. Log in with `ADMIN_USERNAME`/`ADMIN_PASSWORD`, confirm real zeros, then immediately change the admin password.
8. **Verify the icon system** — favicon in dark and light browser tabs, `/manifest.webmanifest` icons + shortcuts, iOS home-screen icon and splash. All assets regenerate via `npm run icons:generate` (see docs/BRAND_GUIDELINES.md §10).
9. **Confirm honesty settings** — dashboard shows zero sample rows; `SEED_DEMO_DATA=false`; empty public lists show "Be the first" CTAs.

## 2. Domain & DNS

- Add the domain in Vercel → Settings → Domains.
- Apex: A record `76.76.21.21` (or ALIAS/ANAME where the DNS supports it). Subdomain `www`: CNAME `cname.vercel-dns.com`.
- HTTPS certificates are issued automatically by Vercel; force redirects to the canonical host.
- Keep `/admin/*` unlinked and `noindex`; do not create a DNS alias for admin.

## 3. Staging vs production

| | Staging | Production |
|---|---|---|
| Vercel project | Separate project (or preview deploys) | Main project |
| Database | Separate DB, `SEED_DEMO_DATA=true` allowed | Real DB, `SEED_DEMO_DATA=false` |
| Data | Labeled sample data for demos | Real records only; empty states honest |
| Secrets | Dummy provider keys | Owner-verified provider keys only |

Every pull request gets a Vercel preview URL; previews connect to the staging DB, never production.

## 4. Backup & restore runbook

1. **Provider backups:** enable Neon/Supabase point-in-time restore and daily backups where the plan allows.
2. **Logical dumps:** scheduled `pg_dump` from an operator machine or GitHub Action to encrypted off-site storage (weekly full, daily incremental where feasible).
3. **Before destructive ops** (schema changes via `db push`, bulk edits): take an explicit dump first and record it in the ops log.
4. **Restore drill:** quarterly, restore the latest dump into a scratch database, run `tsc`-gated app against it, verify `/api/health` and a seeded taxonomy query. A backup that has never been restored is not a backup.
5. **Incident order:** stop writes → restore scratch → validate → cut over `DATABASE_URL` → audit what was lost.

## 5. Launch readiness checklist

- [ ] Legal review: Terms, Privacy, Cookies; Ethiopian data-protection compliance mapping (Proclamation No. 1287/2023) reviewed by counsel.
- [ ] Provider verification: payment merchant + regulatory requirements; SMS provider for OTP.
- [ ] Security review: headers live, secrets audit, `SEED_DEMO_DATA=false`, admin password rotated, rate limits active.
- [ ] Load test: baseline traffic simulation on `/`, `/browse`, `/api/ai/chat`; note in-memory rate-limit limits.
- [ ] SEO basics: sitemap, robots, metadata, OG images; no thin generated pages.
- [ ] Accessibility pass: keyboard-only walkthrough and screen-reader spot check on critical flows.
- [ ] Support ready: leads inbox staffed (SUPPORT role), response-time expectation stated on `/contact`.
- [ ] Backup drill completed and documented.
- [ ] Monitoring: uptime check on `/api/health`; Vercel analytics reviewed; error alerts on 500s.
- [ ] Rollback plan: last good deployment pinned; `db push` changes rehearsed on staging first.

## 6. Ongoing operations

- Deploys: GitHub main → Vercel production; CI gates (`tsc --noEmit`, `next build`) must pass.
- Schema changes: rehearse on staging DB → dump prod → `npx prisma db push` → verify health; adopt migrations when stable.
- Credential rotation: `SESSION_SECRET` rotation invalidates all sessions (acceptable, DB-backed); admin password changed on any suspicion.
- The `/api/health` endpoint and the admin dashboard's "sample rows = 0" check are the two permanent honesty probes in production.


---

## Migrations (from 2026-12 mega-upgrade)

The schema moved from `db push` to real migrations:

1. One-time on production (done 2026-12-15): additive `prisma db push` synced
   the live DB to the current schema (created QuickJob*, RateLimitWindow,
   NotificationDelivery, AiUsage, WorkerAvailability + nullable columns), then
   `npx prisma migrate resolve --applied 00000000000000_init` baselined the
   history. **Incident root cause:** the baseline migration was never applied,
   so the new code's queries (User.telegramChatId, RateLimitWindow) threw and
   every login/register failed with a generic "INVALID".
2. **Automatic since 2026-12-15:** `npm run build` runs
   `prisma generate && prisma migrate deploy && next build`, so Vercel applies
   pending migrations on every deploy — a forgotten migration can no longer
   break production silently. Migrations must stay additive (new tables,
   nullable columns, defaulted columns) so they are compatible with the
   previous deployment that is still serving traffic during the build.

## Cron (quick-jobs sweep)

`/api/cron/quick-jobs` expires stale claim windows, applies the one-time
auto-extend with radius widening, runs auto-confirm for opted-in jobs and
drains the notification queue. Two triggers keep it running on the Hobby
plan (Hobby only allows once-per-day Vercel crons):

1. **GitHub Actions, every 5 minutes** — `.github/workflows/cron-quick-jobs.yml`
   pings the production endpoint (`tatari-gold.vercel.app`). Set the
   `CRON_SECRET` repository secret to the same value as the Vercel env var;
   if the endpoint is unprotected, the secret can stay unset.
2. **Vercel daily safety net** — `vercel.json` registers the same path once a
   day at 03:00 UTC (06:00 Addis). Vercel sends
   `Authorization: Bearer $CRON_SECRET` automatically when the env var is set.

## New provider env vars

See docs/LAUNCH_CHECKLIST.md §1 — AI (AI_PROVIDER/AI_API_KEY/AI_MODEL),
Telegram (TELEGRAM_BOT_TOKEN), SMS (SMS_PROVIDER — not connected until tested
with real Ethiopian numbers), CRON_SECRET. Every disconnected provider shows
an honest "not connected" state; nothing pretends to be delivered.
