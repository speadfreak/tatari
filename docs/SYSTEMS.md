# Systems 2–5 — Architecture & Honest States

Status as of this build. Every claim here mirrors what the code actually does.

| System | Status | Key surfaces |
| --- | --- | --- |
| 1. Tatari Work Manager | Shipped (earlier release) | `/app/business/work`, worker views, payroll records |
| 2. Tatari Line | **Shipped (Telegram real; SMS/USSD/WhatsApp honest not-connected)** | `/line`, `/api/line/*`, `/admin/line`, `/app/agent/line` |
| 3. Tools & Materials Hub | **Shipped (request-and-quote, not checkout)** | `/tools`, `/app/tools`, `/app/supplier`, `/admin/tools` |
| 4. Safety & Insurance | **Shipped (referral-only insurance)** | `/safety`, `/safety/[slug]`, `/app/safety`, `/insurance`, `/admin/safety` |
| 5. Labor Insights | **Shipped (k-anonymity enforced)** | `/insights`, `/admin/insights` |

## System 2 — Tatari Line (no-smartphone access)

- One pure state machine (`src/lib/line/menu.ts`) drives every channel; channel
  adapters only transport text (`src/lib/line/channels.ts`).
- **Telegram is fully functional** once `TELEGRAM_BOT_TOKEN` and
  `TELEGRAM_WEBHOOK_SECRET` are set. The webhook verifies the secret-token
  header (fail closed), is idempotent per `update_id`, and logs every message
  (inbound/outbound, status `SENT|FAILED|NO_CHANNEL|BLOCKED|OPTED_OUT`).
- **SMS: NOT connected.** The interface is ready (`SmsProvider`), the endpoint
  returns an honest `501 NOT_CONNECTED`, and nothing pretends to deliver.
- **Candidate Ethiopian SMS providers to evaluate** (for the contract phase —
  **none are integrated, none are tested, listing ≠ endorsement**):
  - Ethio Telecom SMS gateway / enterprise messaging packages
  - Local SMS aggregators operating in Ethiopia (evaluate: coverage, delivery
    reports, sender-ID rules, pricing per segment, GDPR-style data terms)
  - International providers with Ethiopian routes (Twilio, Infobip, Africa's
    Talking — verify in-country delivery quality and local regulations)
- **USSD: NOT connected.** The stateless menu endpoint (`/api/line/ussd`) is
  live and awaiting an aggregator contract; response envelope is finalized
  with the aggregator during integration.
- **WhatsApp: behind `FEATURE_WHATSAPP_LINE` (default OFF).** Placeholder,
  returns honest `503`.
- Flows implemented: register (name → trade → sub-city), availability with
  auto-expiry, open-jobs list + numeric claim, my-jobs summary, attendance
  check-in (method `TELEGRAM`/`LINE_CODE`, late minutes computed), help,
  STOP opt-out, language switch, LINK <code> identity linking (OTP codes
  generated from the web profile, 15-min TTL), UNSAFE safety alert
  ("Tatari is not an emergency service" on every reply, admin notification
  via the existing notify queue).
- Admin: `/admin/line` — per-channel kill switches (a channel can only be
  enabled when its adapter is genuinely connected), redacted traffic log,
  opt-out management, webhook health. Menu text is data (code defaults +
  `LineMenuText` overrides).
- Agent console: `/app/agent/line` — register a worker in taps with explicit,
  audited consent; printable Tatari ID card with QR.

## System 3 — Tools & Materials Hub

- **Request-and-quote, NOT checkout.** No cart, no card, no gateway. Prices
  exist ONLY as typed by suppliers (`priceEtb` nullable by design). Indicative
  totals are arithmetic over supplier-entered lines and are labeled as such.
- Flow: request builder (project-linked or standalone, AI starter lists are
  rule-based and labeled "edit before sending") → send to up to 8 suppliers →
  side-by-side quote comparison → accept → order record → supplier confirms /
  marks delivery → buyer confirms receipt.
- Payments: **manual recording only** (`SupplierPaymentRecord`), two-sided
  acknowledgment (buyer records, supplier confirms). `PaymentProvider`
  adapter interface is ready (`src/lib/tools-hub/payment-provider.ts`) —
  nothing moves money. Banner: "Tatari records payments, it does not move
  money."
- Rentals: date-range requests, supplier confirmation, handover/return
  status with checklist notes; deposits are notes/statuses only.
- Revenue modules are config-driven and default to 0: quote-request fee,
  order commission (shown to the buyer before accepting), promoted slots
  (always rendered with a visible "Promoted" label). Workers never pay.
- Admin: `/admin/tools` — supplier verification (badge levels NONE/BASIC/
  VERIFIED, separate from worker ladder), revenue config (audit-logged).

## System 4 — Safety & Insurance

- Training library: bilingual course content in `src/lib/safety/content.ts`
  (site basics, working at height, electrical & tools — generic honest
  guidance, no invented statistics). Admin publishes per course; enrollments
  and completions are records with an explicit "not a guarantee" disclaimer.
- Briefing templates (shift-start, hot work) are available for Work Manager
  foremen via `recordBriefingAction`.
- Incident reports: severity (HIGH/CRITICAL page admins via notify queue),
  category, free-text place (no GPS), witnesses, resolution workflow,
  audited review states.
- Insurance: **referral-only.** "Tatari does not provide insurance" is
  printed wherever insurance is discussed. Partners appear only when an
  admin activates them with a signed agreement reference. Referrals carry
  minimal data (kind + note) behind explicit user consent, audited.

## System 5 — Labor Insights

- `aggregateInsights()` (`src/lib/insights/kanonymity.ts`) is pure and tested.
  Default **k = 5**. Cells with fewer than k consented contributors are
  suppressed entirely (`suppressedCells` counter is honest).
- Only users with an active `InsightConsent(purpose=ANON_STATS)` row enter
  aggregation; consent is per-purpose, revocable, and re-checked at
  generation time. Attributes are approximate only (sub-city, trade).
- Metrics: worker count, median expected daily pay, mean experience, median
  completed quick jobs — medians/means require ≥ k values or they drop to
  null.
- Snapshots are built manually by an admin (audited), stored in
  `InsightSnapshot`, and published explicitly. Public page shows methodology,
  consent toggle and published snapshots with k and suppression counts.
