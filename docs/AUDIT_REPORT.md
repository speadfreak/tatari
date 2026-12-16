# TATARI — Re-audit report (Phase 0, 2026-12 mega-upgrade)

Scope: fresh-eyes audit of security, reliability, frontend, i18n/SEO before the
Quick Jobs / AI build-out. Statuses: FIXED (in this pass) / OPEN (tracked in
docs/TECH_DEBT.md). Verified where the environment allows; anything not
verifiable in-sandbox is marked plainly.

## Security

| # | Finding | Severity | Status |
|---|---|---|---|
| S1 | Rate limiter was in-memory → ineffective across serverless instances | High | **FIXED** — shared-store limiter (`RateLimitWindow` table, atomic upsert) for auth/AI/contact-sensitive paths; memory limiter stays for cheap paths; graceful degradation documented |
| S2 | No login lockout (brute force) | High | **FIXED** — DB-backed 5/15min lock per identifier+IP (`login-lock`), audit-logged |
| S3 | No CSP header | Medium | **FIXED** — CSP shipped (first-party only; `unsafe-inline` needed by Next bootstrap + framer inline styles — documented trade-off) |
| S4 | Health endpoint did not actually ping the DB | Medium | **FIXED** — real `SELECT 1`, queue depth, provider truth states |
| S5 | Admin stealth gate + server-side double check | — | Verified OK (middleware rewrite + layout `hasGate()`; genuine 404) |
| S6 | Sessions: opaque token, SHA-256 at rest, httpOnly+sameSite | — | Verified OK |
| S7 | TOTP 2FA for admins | Medium | OPEN → TECH_DEBT T1 (needs owner decision on authenticator flow) |
| S8 | Full git-history secret scan | Medium | OPEN → TECH_DEBT T2 (needs `gitleaks` in CI; no secrets seen in working tree; token in git remote URL is local-only) |
| S9 | Upload validation | — | No user uploads exist yet (document verification is Phase 3) — designed private+signed when built |
| S10 | `npm audit` (prod deps): 5 high in zod edge APIs (TemplateLiteral ReDoS, oversized collections, deepmerge stack) — none reachable via our standard form schemas | Medium | OPEN → TECH_DEBT T3 (plan a zod v4 upgrade as a dedicated change; not bundled into a mega-drop) |
| S11 | Object-level authorization | High | **FIXED for Quick Jobs** — every action re-checks ownership/membership server-side (employer-only confirm, object-level 404 on other employers' live screens, claim authorization per role); rest of app previously audited |

## Reliability

| # | Finding | Severity | Status |
|---|---|---|---|
| R1 | No Prisma migrations (db push flow) | High | **FIXED** — baseline migration generated offline (`prisma/migrations/00000000000000_init`); prod must run `prisma migrate resolve --applied 00000000000000_init` once, then `migrate deploy` (documented in DEPLOYMENT.md). Nothing was run against the production DB from here |
| R2 | Claim/confirm race conditions | High | **FIXED** — unique `@@unique([jobId, workerId])` claim + transactional conditional `updateMany` guards + slot-overflow check |
| R3 | No notification queue (fan-out lost on serverless) | High | **FIXED** — `NotificationDelivery` queue with dedupe key, retries (attempts<3), quiet hours (Addis TZ), honest statuses (SENT/FAILED/NO_CHANNEL/SKIPPED_QUIET_HOURS), cron drain every 5 min |
| R4 | No test suite at all | High | **FIXED** — vitest, 28 unit tests (state machine, matcher, hard filters, fairness, reliability, fees, AI safety, i18n parity) |
| R5 | Double-submit guards on Quick Job mutations | Medium | **FIXED** — idempotent claim (unique), conditional transitions (updateMany with status precondition) |
| R6 | Timezone: Addis handling | — | Verified OK (notifications use UTC+3 fixed offset — Ethiopia has no DST) |
| R7 | N+1 audit on new queries | — | Verified OK (rankForJob takes one findMany + one rank pass; aggregation capped; indexes added on all Quick Job access paths) |

## Frontend (phone-first)

| # | Finding | Severity | Status |
|---|---|---|---|
| F1 | Overlap audit: bottom nav / chat launcher / back-to-top / sticky CTAs at 320-430px | Medium | OPEN → TECH_DEBT T4 (needs rendered screenshots at 320/390/430 — not verifiable in this sandbox; existing z-index layering reviewed, no change without visual evidence) |
| F2 | New Quick Jobs UI built phone-first (bottom sheets pattern, big targets, skeletons) | — | Built this pass; 390px visual check listed in LAUNCH_CHECKLIST (sandbox has no browser; see honest note) |
| F3 | Keyboard-covering inputs | Medium | OPEN → TECH_DEBT T4 (interactiveWidget: resizes-content already set) |
| F4 | Lighthouse CI green (mobile gate: perf ≥60 CI-calibrated, CLS ≤0.05 hard error) | — | Verified OK from previous pass; runs on every push |

## i18n & SEO

| # | Finding | Severity | Status |
|---|---|---|---|
| I1 | i18n parity tooling broken (ESM import of .ts) | Medium | **FIXED** — replaced by a real test (`i18n-parity.test.ts`) that fails CI on missing Amharic keys; script kept for local use via tsx |
| I2 | Quick Jobs: full EN + አማርኛ parity | — | **FIXED** (test-enforced) |
| I3 | Canonical/hreflang/JSON-LD | — | Verified OK (existing sitemap/robots/JSON-LD untouched) |
| I4 | Public /quick-jobs page indexed with honest empty state | — | Built this pass (live board only when real jobs exist) |

## Decisions taken (flagged to owner)

1. **Urgency fee ships OFF** (enabled=false, 0 flat / 0%) — pricing logic change
   requires your sign-off per the ground rules; the config UI is ready and
   audit-logged when you turn it on.
2. **Employer no-show ledger** — no employer reliability profile exists yet;
   employer no-shows are tracked via reports + admin review (honest gap, T5).
3. **zod upgrade** deferred out of this drop to keep the mega-change reviewable.

---

# Phase 0 mini-audit — Work Manager build-out (2026-12-17)

Pre-build verification before Systems 1–5. Statuses: VERIFIED (checked, OK) /
FIXED (fixed this pass) / OPEN (tracked).

| # | Check | Result |
|---|---|---|
| P0-1 | Object-level authorization on existing records | **VERIFIED** — Quick Jobs actions re-check `postedById` / role server-side on every mutation; applications, contacts and bookings carry the same guards from the previous audit (S11) |
| P0-2 | Rate limiting works on serverless (shared store) | **VERIFIED** — `dbRateLimit` (Postgres `RateLimitWindow`, atomic upsert) on auth/AI/leads/contact; Work Manager check-ins now rate-limited through the same shared store |
| P0-3 | Migrations in place and applied by the build | **VERIFIED** — baseline `00000000000000_init` + `20261217000000_work_manager`; `npm run build` runs `migrate-if-db.mjs` (skips honestly in CI without a DB, fails loudly with a DB) |
| P0-4 | Notification queue with retries and dedupe | **VERIFIED** — `NotificationDelivery`: unique dedupeKey, attempts<3 retry via cron, honest statuses, quiet hours in Addis TZ; queue health on /api/health |
| P0-5 | CI gates | **FIXED** — no workflow ran type-check/tests/build/secret-scan; new `.github/workflows/ci.yml` runs all four on every push (lint gate tracked as TECH_DEBT: eslint flat-config migration) |
| P0-6 | No secrets in git history | **VERIFIED** — pattern scan over full history (`ghp_`, `github_pat_`, `sk-`, AKIA, private-key blocks): zero hits; `.env` git-ignored; the CI secret scan keeps enforcing this |
| P0-7 | Work Manager migration is additive-only | **VERIFIED** — `prisma migrate diff` old→new schema: 20 new tables + 1 nullable column + FKs/indexes; zero DROP/DELETE/UPDATE — safe against the deployment still serving during build |

Honest notes: real SMS delivery, real Telegram traffic and real GPS were not
verifiable in this environment (no provider configured) — the corresponding
features report honest "not connected" states instead of pretending.

---

## Addendum — Systems 2–5 review pass (this build)

| # | Check | Result |
|---|---|---|
| S2-1 | Line webhook auth | **VERIFIED** — Telegram webhook rejects without `x-telegram-bot-api-secret-token` matching `TELEGRAM_WEBHOOK_SECRET` (fail closed when unset); SMS/USSD/WhatsApp return honest 501/503 rather than accepting unauthenticated input |
| S2-2 | Line abuse protection | **VERIFIED** — per-address in-memory limiter (20 msg/min) + opt-out honored instantly; traffic logged with statuses, never fake "sent" |
| S2-3 | Line privacy | **VERIFIED** — admin log view shows direction + status with redacted bodies; identity linking requires a 15-min TTL code from the web profile; no data is exposed to unverified numbers |
| S2-4 | Hub money safety | **VERIFIED** — zero checkout code paths; prices only from supplier input (nullable `priceEtb`); payments are manual records with two-sided acknowledgment; no provider adapter moves money |
| S2-5 | Hub object-level authz | **VERIFIED** — supplier membership checked on every catalog/quote/order/rental mutation; buyer checks on request/accept/receipt |
| S3-1 | Insurance boundaries | **VERIFIED** — no underwrite/quote/sell code paths; partners require an admin-set signed-agreement reference to activate; referrals are minimal data + explicit consent; disclaimers on every insurance surface |
| S3-2 | Incident reporting | **VERIFIED** — audited; HIGH/CRITICAL fan out to admins via the notify queue with dedupe keys; resolution workflow audited |
| S4-1 | k-anonymity | **VERIFIED** — unit-tested engine; cells < k suppressed entirely; medians need ≥ k values; consent re-checked at generation; no GPS/free-text attributes |
| S4-2 | Insights consent | **VERIFIED** — per-purpose `InsightConsent` with revocation; only active consent rows enter aggregation |
| S5-1 | Migration additive-only | **VERIFIED** — `20261216171926_systems_2_to_5_*` created with `prisma migrate dev` (not `db push`); all new tables + nullable columns, no destructive statements against existing data |
| S5-2 | Kill switches | **VERIFIED** — Line channels can only be enabled when the adapter is genuinely connected; `FEATURE_WHATSAPP_LINE` default OFF |
