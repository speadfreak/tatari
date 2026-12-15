# TATARI — Security & Privacy

## 1. Authentication design

- **Passwords:** scrypt via `node:crypto` (no native deps), per-user random salt, timing-safe comparison. Passwords are never logged, never sent to the client after hashing.
- **Login:** one identifier field accepting username OR email OR phone + password; Zod-validated server-side; failures are generic ("invalid credentials") to avoid enumeration.
- **Sessions:** DB-backed (`Session` model, hashed token), `httpOnly`, `Secure`, `SameSite=Lax` cookies. Rotation on login, privilege change, and password reset. Server-side revocation (logout, admin force-logout) is immediate.
- **Phone OTP:** designed but not connected — no SMS provider is trusted yet, so no OTP UI pretends to work. Honest states only.

## 2. Rate limiting & validation

- In-memory rate limiting: login attempts (per identifier+IP), registration, `/api/v1/leads`, `/api/ai/chat`. Documented limitation: per-instance only; Redis-backed limiting planned before horizontal scale.
- All input is Zod-validated server-side in actions and API routes; unknown fields stripped; size caps on text fields; honeypot on public forms.
- CSRF posture: mutations run through server actions (same-origin POST semantics) plus `SameSite=Lax` cookies; no state-changing GET endpoints.

## 3. Security headers (`next.config.ts`)

| Header | Value |
|---|---|
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | camera/microphone/geolocation restricted to the features that need them |
| Strict-Transport-Security | enabled on HTTPS (Vercel default) |
| Content-Security-Policy | staged rollout: report-only first, then enforce; inline styles limited to the theming layer |

## 4. Secrets policy

- All secrets live in environment variables, documented in `.env.example`: `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SEED_DEMO_DATA`, feature flags, AI/email/SMS/storage/payment adapter keys.
- Nothing secret is ever prefixed `NEXT_PUBLIC_`; the client bundle is audited for leakage.
- `SESSION_SECRET` is at least 32 random bytes; rotation invalidates sessions (safe, DB-backed).
- Secrets exist only in Vercel env settings and the operator's local `.env`; never in the repo, docs, screenshots, or client code.

## 5. Audit log

`AuditLog` records sensitive actions: logins, verification decisions, fee/settings changes, role changes, impersonation, moderation actions, deletes. Entries store actor, action, target, IP, timestamp, metadata; append-only; viewing restricted to ADMIN/SUPER_ADMIN (see `RBAC_MATRIX.md`).

## 6. Privacy

- **Minimal data:** collect only what the marketplace needs — identity for verification, skills for matching, contact for work. No behavioral tracking, no ad pixels, no selling data.
- **Consent for ID documents:** identity uploads happen only inside the verification flow with explicit consent; documents are stored in a **private bucket**, accessed by reviewers via short-lived links, never public URLs.
- **Retention:** verification documents are deleted after the decision plus a defined retention window (final window pending legal review); account data is retained while the account is active.
- **Data export & deletion:** roadmap item — self-serve export and account deletion with a documented erasure flow. Until shipped, requests are handled manually via support.
- **Ethiopian compliance flag:** Ethiopia's Personal Data Protection Proclamation (No. 1287/2023) applies. Compliance mapping (consent records, processor agreements, breach handling) is flagged for legal review before launch. This is a tracked obligation, not a checkbox.

## 7. Anti-exploitation rules (security-adjacent product policy)

1. No upfront fees from workers; fee configuration only via `PlatformSetting` with history.
2. Employer verification required for bulk hiring tools.
3. Report flow present on every listing; reports are immutable records until resolved.
4. No fake data in production; sample data only behind `SEED_DEMO_DATA=false` in prod (on only in demo environments, labeled).
5. No simulated payments; manual payment records are counterparty-confirmed and labeled "unconfirmed by provider".

## 8. Upload validation plan

- Size caps and MIME sniffing (magic bytes, not client-declared type).
- Images re-encoded server-side (strip EXIF, including GPS).
- Filenames generated server-side; original names never used in storage paths.
- Documents stored in the private bucket; access only through short-lived signed reads for reviewers.
- Upload endpoints rate-limited and session-gated.

## 9. Injection & XSS posture

- SQL injection: Prisma parameterized queries; no string-built SQL.
- XSS: React escaping everywhere; `dangerouslySetInnerHTML` prohibited except sanitized, reviewed cases (rich content planned with a sanitizer).
- Dependency risk: lockfile pinned, `npm audit` in CI checklist; provenance of any new dependency reviewed by the owner.
- Client storage: no sensitive data in localStorage; theme/locale only.

## 10. Incident response (lightweight, owner-run)

1. Reproduce/contain (revoke sessions via DB, disable feature flag, roll back deploy).
2. Assess data exposure; if personal data affected, document scope and notify affected users honestly.
3. Patch, add a regression test, and log the incident in the audit trail.
4. Review: every incident ends with one security control improved.


---

## Quick Jobs location & privacy (2026-12 upgrade)

- **Consent-gated:** GPS coordinates are captured ONLY when the poster ticks
  explicit consent in Quick Post. The safe default is sub-city/woreda matching
  (no GPS at all).
- **Approximate by design:** stored coordinates are rounded to 0.01° (~1.1 km
  cell) — `approximate()` in `src/lib/quick-jobs/geo.ts`. Exact coordinates
  never touch the database. Continuous tracking does not exist in Tatari.
- **Exact address sharing:** the location note is only revealed on the live
  screen of the CONFIRMED counterparty, after confirmation.
- **Retention:** approximate coordinates are deleted with the job record per
  the retention setting; no location history is ever built.
- **Workers:** worker home locations are never stored or shown; matching uses
  sub-city text + (opt-in, approximate) on-demand location.

## AI data flows (2026-12 upgrade)

- Single server-side module (`src/lib/ai`) — keys never reach the client.
- **Minimum data:** prompts carry only the text needed for the task (note
  drafts, help articles); NO user ids, phone numbers, emails or exact
  addresses are included in any prompt.
- **Untrusted-data wrapper:** all user text is fenced as data
  (`trustedDataBlock`) with sanitization (`sanitizeUntrusted`) —
  prompt-boundary impersonation is stripped and unit-tested.
- **Refusals (unit-tested):** assistant refuses to reveal other users' PII,
  bypass verification, or request upfront fees from workers.
- **No guarantees:** AI output is checked against guarantee-language patterns
  (`violatesNoGuarantee`); the UI always labels AI content and shows the
  provider honestly ("rule-based" vs the actual LLM).
- **Governance:** every call logged in `AiUsage` (feature, provider, latency,
  estimated cost); per-feature switches + kill switches in /admin/ai
  (`ai.manage`); global daily budget cap (`aiDailyBudgetUsd` setting);
  prompt version visible and rollback-able.
- **Opt-out:** feature switches disable AI paths; rule-based fallbacks keep
  the product working without any AI provider.
