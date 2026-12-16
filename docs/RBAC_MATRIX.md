# TATARI — RBAC Matrix

Twelve roles on `User.role`. Every permission check runs server-side; UI gating is a mirror, never the gate.

## 1. Roles

| Role | Who | Purpose |
|---|---|---|
| SUPER_ADMIN | Joseph James / first account from `ADMIN_USERNAME` | Full control: roles, fees, flags, AI kill switch |
| ADMIN | Senior operator | Operational default: users, verification, moderation, audit |
| MODERATOR | Content safety staff | Listings and reports moderation |
| VERIFIER | Trust & safety reviewers | Verification decisions (all types) |
| SUPPORT | Support inbox staff | Leads inbox, user assistance (read-mostly) |
| FINANCE | Payment oversight | Ledger views, manual payment records |
| CONTENT_EDITOR | Content staff | FAQ, help articles, stories |
| SEO_MANAGER | Growth | SEO metadata and page fields |
| AGENT | Tatari Agents | Assisted worker registration (consent + audit) |
| WORKER | Skilled worker | Profile, applications, bookings, reviews |
| EMPLOYER_OWNER | Business account owner | Org, jobs, hiring pipeline, reviews |
| CUSTOMER | Individual booker | Requests, bookings, reviews |

## 2. Capability matrix

| Capability | SUPER_ADMIN | ADMIN | MODERATOR | VERIFIER | SUPPORT | FINANCE | CONTENT_EDITOR | SEO_MANAGER | AGENT | WORKER | EMPLOYER_OWNER | CUSTOMER |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Manage users (suspend, delete) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Verify identity/skill/employer/agent | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Moderate listings & reports | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Edit content (FAQ/help/stories) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Manage settings & fees | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| View audit log | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Impersonate user | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Manage admins & roles | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| View finance records | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Moderate AI (kill switch, logs) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Register workers as agent | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| Post jobs & hire | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| Apply to jobs | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| Book services | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Leave reviews | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |

Footnotes:
- ADMIN is the operational default; SUPER_ADMIN can do everything. Scoped exceptions (e.g., SEO metadata for SEO_MANAGER) use narrow checks, not wider roles.
- SUPPORT reads users/leads but cannot mutate user state; agent registrations are audited and labeled "Registered via Tatari Agent".
- Reviews require a confirmed completed transaction, regardless of role.

## 3. Enforcement points

| Layer | Mechanism |
|---|---|
| Session | `src/lib/auth`: `requireRole(...)` / `assertPermission(capability)` at the top of every action and API route |
| Server actions | `src/actions/*` re-check role + ownership (only the job's owner moves its applications) |
| Admin routes | `/admin/*` layout gate rejects non-admin roles; per-page checks |
| API routes | `/api/v1/*` and `/api/ai/chat` validate session and role before writes |
| UI gating | Nav items and buttons hidden per role — a mirror, never authoritative |
| Audit | Verify, fee/role change, impersonation, delete → `AuditLog` with actor + target |

## 4. Ownership rules (beyond roles)

- WORKER edits only their own profile/applications; EMPLOYER_OWNER only their organization's jobs; CUSTOMER only their own requests/bookings.
- VERIFIER/ADMIN/SUPER_ADMIN decide verifications; a verifier cannot decide on their own account (self-review blocked).
- FINANCE views payment records but cannot edit fees — SUPER_ADMIN owns fee changes via `PlatformSetting` with history.

## 5. Tests planned to prove denials

1. **Vitest unit matrix:** every ❌ pair above is asserted denied server-side, generated from this table — the matrix is the source of truth.
2. **Vitest ownership tests:** cross-tenant attempts (worker A editing worker B's profile) are denied.
3. **Playwright E2E:** WORKER hitting `/admin` is redirected without data leak; MODERATOR cannot open `/admin/settings`; crafted requests cannot call verification actions.
4. **Regression guard:** CI fails if a server action lacks a `requireRole`/`assertPermission` call.

## 3. Work Manager — per-project roles (System 1)

Project roles live on `ProjectMember.projectRole` (not on `User.role`).
The project owner is implicitly OWNER. Source of truth:
`src/lib/work-manager/access.ts` — every Work Manager action re-checks
membership server-side (IDOR-safe). Tests: `src/lib/__tests__/work-manager.test.ts`.

| Capability | OWNER | SITE_MANAGER | FOREMAN | ACCOUNTANT | VIEWER |
|---|---|---|---|---|---|
| View project | ✅ | ✅ | ✅ | ✅ | ✅ |
| Edit project / status | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage members | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage crews | ✅ | ✅ | ✅ | ❌ | ❌ |
| Mark attendance | ✅ | ✅ | ✅ | ❌ | ❌ |
| Edit attendance (reason + audit) | ✅ | ✅ | ✅ | ❌ | ❌ |
| Manage tasks | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create work logs | ✅ | ✅ | ✅ | ❌ | ❌ |
| Manage issues | ✅ | ✅ | ✅ | ❌ | ❌ |
| View payroll | ✅ | ✅ | ✅ | ✅ | ✅ |
| Manage payroll (periods, entries, advances, deductions) | ✅ | ❌ | ❌ | ✅ | ❌ |
| Approve payroll entries | ✅ | ❌ | ❌ | ✅ | ❌ |

Worker-side access (check-in, statements, disputes) is granted by active
`CrewMember` membership — a worker can only ever see and act on their own
records. Budget notes are owner-private and never sent to worker views.
