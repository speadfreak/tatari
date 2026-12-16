# LAUNCH CHECKLIST — Tatari production go-live

## 1. Environment variables (Vercel Project Settings — server-side only)

| Var | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | YES | Neon Postgres (pooler URL) |
| `SESSION_SECRET` | YES | Session cookie signing — `openssl rand -base64 48` |
| `APP_URL` | YES | https://tatari-gold.vercel.app (or custom domain) |
| `ADMIN_GATE_HASH` | YES | Secret admin path fragment (currently /#jj2727/admin — rotate before public launch) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | YES | First Super Admin — **CHANGE from default before launch** |
| `CRON_SECRET` | recommended | Protects /api/cron/quick-jobs — set on Vercel AND as the GitHub Actions repo secret (the cron-quick-jobs workflow sends `Authorization: Bearer`) |
| `AI_PROVIDER` (`anthropic`/`openai`/`none`) + `AI_API_KEY` + `AI_MODEL` | optional | LLM features; without it everything runs labeled rule-based fallbacks |
| `TELEGRAM_BOT_TOKEN` | optional | Quick Job alerts + OTP fallback via bot (honest "not connected" until set) |
| `SMS_PROVIDER` | optional | OTP/alerts SMS adapter — NOT CONNECTED until tested with real Ethiopian numbers |
| `EMAIL_PROVIDER` | optional | Email channel (log by default) |
| `FEATURE_*` flags | optional | aiChat / payments / pwa / seedDemoData |

## 2. Accounts & keys the owner must create (with exact steps)

1. **Telegram bot** — message @BotFather → /newbot → copy token → set
   `TELEGRAM_BOT_TOKEN`. Each worker opts in (chat id captured by the bot's
   /start flow — Phase 3 wiring). Until then the queue records NO_CHANNEL.
2. **LLM** — Anthropic console → create key → `AI_PROVIDER=anthropic`,
   `AI_API_KEY=sk-ant-...`, optional `AI_MODEL=claude-haiku-4-5`. Budget cap:
   set PlatformSetting `aiDailyBudgetUsd`.
3. **SMS for Ethiopia** — evaluate Ethio Telecom bulk SMS, Africa's Talking
   and Twilio against real +2519 numbers BEFORE any claim of support. Set
   `SMS_PROVIDER` only after a delivered test SMS.
4. **Payments** (Telebirr / Chapa) — Phase 3; `FEATURE_PAYMENTS` stays false
   until a provider contract + sandbox test passes.

## 3. Database & migrations (one-time, in order)

1. `npx prisma migrate resolve --applied 00000000000000_init` (baseline was
   created offline; schema already matches via db push).
2. From now on: `npx prisma migrate deploy` on every release (no more db push).
3. Re-run `npm run db:seed` only for taxonomy/settings (never demo data in prod).
4. Backups: enable Neon point-in-time restore; documented restore drill = T5
   in TECH_DEBT (not yet run — honest).

## 4. Security must-do before public launch

- [ ] Change default admin password (forced on first login — verify in /admin)
- [ ] Rotate `ADMIN_GATE_HASH` to a new secret fragment
- [ ] Confirm `SEED_DEMO_DATA` is unset/false in production
- [ ] Review /admin/audit after first week
- [ ] TOTP 2FA (T1) — decision needed
- [ ] Legal review: Ethiopian labor proclamation alignment for same-day work,
      data protection (location consent flow shipped), terms for urgent work

## 5. Verification gates

- [ ] CI green: typecheck + 28 unit tests + build + Lighthouse CI (CLS hard gate)
- [ ] Visual pass at 390px AND 1440px (needs a browser — T4 in TECH_DEBT)
- [ ] Load sanity: one job, 50 simulated claims (script exists as TODO T6)
- [ ] /api/health shows database ok + queue depth 0
- [ ] Honest states verified: SMS/Telegram/payments show "not connected"
- [ ] Amharic pass: language switch on Quick Post → claim → confirm (parity test enforces keys; human proofread recommended)

## 6. Pilot plan — Addis Ababa (per owner brief)

- **Scope:** 2 sub-cities (Bole + Addis Ketema), 3 trades (construction helper,
  cleaner, plumber), manual ops to start.
- **First 100 workers:** register via Tatari Agents (consent + audit), phone
  verification, Badge 1+ for alert eligibility; availability toggle ON during
  pilot hours (7:00–19:00 EAT).
- **First 20 employers:** white-glove onboarding; posting gate = Badge 1;
  watch fill rate + no-shows weekly.
- **Daily routine:** morning queue check (/admin/quick-jobs: open jobs, notify
  failures), dispute review, no-show follow-ups (warnings first), payment
  confirmations spot-check.
- **Success metrics (real only):** fill rate ≥60% in 60 min, median time-to-fill,
  no-show rate <15%, worker confirmed-payment rate, repeat employers ≥30%.
- **Weekly:** review fairness distribution (no same-5-workers dominance),
  adjust weights only via config with audit note.

---

## Systems 2–5 launch gates (new)

### Tatari Line
- [ ] TELEGRAM_BOT_TOKEN + TELEGRAM_WEBHOOK_SECRET set; webhook registered with `setWebHook` and secret header verified by sending /start
- [ ] `/admin/line` shows TELEGRAM enabled, other channels honestly "off"
- [ ] UNSAFE alert reaches an admin end-to-end (test chat)
- [ ] STOP opt-out tested; opt-out list visible in admin
- [ ] SMS/USSD: provider contract signed BEFORE enabling; candidate providers and evaluation criteria in docs/SYSTEMS.md; never claim tested before a live delivery test passes
- [ ] Legal-reviewed copy for "Tatari is not an emergency service" in both languages

### Tools & Materials Hub
- [ ] Fee config reviewed (defaults 0) and supplier-facing disclosure text approved
- [ ] First supplier verification SOP (badge levels, agreement ref) documented
- [ ] Confirm no checkout copy anywhere in EN/AM ("quote" language only)

### Safety & Insurance
- [ ] Safety course content signed off by a native Amharic safety reviewer
- [ ] "Tatari does not provide insurance" + LEGAL REVIEW flag confirmed on /insurance, referral modal, admin console
- [ ] Incident escalation path defined (who is paged for HIGH/CRITICAL)

### Labor Insights
- [ ] k value confirmed (default 5) and recorded in docs/DECISIONS.md
- [ ] Consent copy reviewed; revocation tested end-to-end
- [ ] First snapshot generated with suppressedCells > 0 verified (honest suppression works)

### Cross-cutting
- [ ] `SEED_DEMO_DATA` stays OFF in production; any sample rows visibly labeled "Sample"
- [ ] Workers-free guarantee spot check: no fee screens in worker flows (Line, Tools, Safety)
