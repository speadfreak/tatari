# TATARI — Admin Panel Specification

Login happens through the main `/login`; after authentication, role gating decides whether `/admin/*` is reachable at all. There is no separate admin URL or backdoor. All admin mutations are server actions with RBAC checks and audit logging.

## 1. Dashboard (`/admin`)

Real-data KPIs only — a zero shows as zero, never padded:

| KPI | Source |
|---|---|
| Users by role | `User` counts |
| Pending verifications | `VerificationRequest(PENDING)` |
| Active jobs / flagged | `Job(PUBLISHED)` / `Job(FLAGGED)` |
| Open reports/disputes | `Report` + `RequestStatus.DISPUTED` |
| New leads | `LeadInquiry` |
| Sample rows present | count of `isSample` rows (must be 0 in production) |

No vanity metrics: if the marketplace is empty, the dashboard says so.

## 2. Users (`/admin/users`)

- Search by username/email/phone; view role, verification level, activity.
- Actions: suspend/restore, force session logout, view audit trail of a user.
- Restricted: role changes and deletion are SUPER_ADMIN actions; SUPPORT sees read-only context.

## 3. Verification queue (`/admin/verifications`)

- Queue of `VerificationRequest` (IDENTITY / SKILL / EMPLOYER / AGENT), oldest-first.
- Reviewer opens the submitted document via private bucket short-lived access — never public URLs.
- Decide APPROVED / REJECTED with a required reason on rejection; decision and reviewer ID are audit-logged.
- Skills verification links `SkillsCheck` records (practical trial / scenario quiz / portfolio + references) and states exactly what was checked — feeding the badge ladder text.
- Self-review blocked: a verifier cannot decide on their own request.

## 4. Jobs & services moderation (`/admin/jobs`)

- List jobs with status DRAFT/PUBLISHED/PAUSED/CLOSED/FLAGGED; moderators can pause or flag with reason.
- Flagged jobs notify the owner with the reason; disputes surface from `RequestStatus.DISPUTED`.
- Moderation actions are audit-logged; no silent edits of employer content.

## 5. Reports & disputes (`/admin/reports`)

- Queue of `Report` entries from the report flow present on every listing.
- Resolve as actioned/dismissed/w escalated; outcomes audit-logged.
- Dispute tooling for bookings: view both sides, set outcome, keep the transaction record intact (reviews are never deleted to hide disputes).

## 6. Content (`/admin/content`)

- FAQ and help article editor (EN/AM fields side by side) feeding the rule-based AI retrieval.
- Stories: publish real worker stories only — no invented testimonials, ever.
- Draft/publish states; CONTENT_EDITOR scope; ADMIN and SUPER_ADMIN override.

## 7. Taxonomy manager (`/admin/taxonomy`) — planned

- CRUD over categories/subcategories/skills with EN/AM names.
- Marked planned in the nav (visible but honest "planned" state) until shipped; taxonomy currently seeded via `db:seed`.

## 8. Settings, fees, flags (`/admin/settings`, `/admin/flags`)

- Fees and platform defaults live in `PlatformSetting`, editable by SUPER_ADMIN only.
- Every change writes a history entry (old value → new value, actor, time) — the configuration history view lists it.
- `FeatureFlag` toggles checked server-side; flags documented in `.env.example`/docs; no flag drives fake content.

## 9. Audit log (`/admin/audit`)

- Append-only viewer over `AuditLog`: actor, action, target, IP, timestamp, metadata.
- Filter by actor/action/target; export planned.
- ADMIN can view; only SUPER_ADMIN can act on anomalies (e.g., force logout all sessions of a user).

## 10. Support inbox (`/admin/leads`)

- `LeadInquiry` list from contact/partners/waitlist forms with statuses (new / in-progress / resolved).
- SUPPORT owns this queue; assignment and notes; no lead is deleted — closing is a status change.

## 11. Super Admin extras

| Section | Capability |
|---|---|
| Role management | Assign/unassign any `UserRole`; every change audit-logged; cannot demote self |
| Configuration history | Timeline of `PlatformSetting`/fee changes with diffs |
| AI controls | `AI_PROVIDER` status, logs of `/api/ai/chat`, global kill switch |
| Feature flags | Toggle flags with descriptions; changes audited |
| Impersonation | Impersonate a user for support, banner shown, session audited, one session at a time |

## 12. Guardrails

1. Every admin table paginates and defaults to oldest-first queues so nothing rots.
2. Destructive actions require a typed confirmation and are audit-logged.
3. The admin UI is English-first with key Amharic labels (verification, users, settings).
4. Admin routes are `noindex`, excluded from sitemaps, and never linked from public pages.
5. If a section depends on a not-yet-connected provider (e.g., payments), the UI shows the honest pending state instead of a dead control.
