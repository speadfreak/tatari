# TATARI — User Journeys

Six v0.1 journeys. Designed-but-unconnected capabilities (OTP, payments) show honest pending states, never fakes.

## Journey 1 — Worker with smartphone: self-registration

**Goal:** create an owned profile and apply to a real job. **Entry:** `/workers` → "Create your free profile" (free; workers never pay upfront fees).

| # | Step | Surface | System effect |
|---|---|---|---|
| 1 | Choose "I'm a skilled worker"; register with phone, email or username + password | `/register` | `User` (role WORKER); Zod-validated; scrypt hash; session issued; audit logged |
| 2 | Complete profile: category, sub-city, skills, experience, day rate | `/app/worker/profile` | `WorkerProfile` + `WorkerSkill` rows |
| 3 | View verification ladder | `/app/worker/verification` | Phone level labeled "requires SMS provider (pending)"; identity upload → `VerificationRequest(IDENTITY, PENDING)` |
| 4 | Browse jobs and apply | `/browse`, `/app/worker` | `Application(APPLIED)`; pipeline visible to both sides |
| 5 | Get hired, complete work | employer-driven | `Application` → HIRED; review only after confirmed transaction |

## Journey 2 — Worker without smartphone: Tatari Agent assisted registration

**Goal:** a worker with no smartphone gets a real profile they own. **Actors:** worker (offline), Tatari Agent (role AGENT, verified via `VerificationRequest(AGENT)`).

| # | Step | Surface | System effect |
|---|---|---|---|
| 1 | Agent meets worker in person, explains the platform | Offline | — |
| 2 | Worker gives verbal consent; agent captures it | `/app/agent/register-worker` | Consent attestation (agent ID, timestamp, method) in `AuditLog` |
| 3 | Agent enters name, phone, category, skills, experience, photo | same form | `User` + `WorkerProfile` created with agent as registrar |
| 4 | Agent sets temporary password; worker changes it at first login | same form | Credential hashed; forced-change flag |
| 5 | Profile queued for review | background | `VerificationRequest(AGENT)`; labeled "Registered via Tatari Agent" until reviewed |
| 6 | Applications and offers relayed by phone | `/app/agent` | `Application` rows on the worker's own account |

**Assisted-registration rules:**
- Mandatory consent script: agent confirms the worker understands what is collected, what becomes public, and how to request deletion — audited.
- The agent attests data accuracy and must be verified (AGENT type) before registering anyone; every registration writes an `AuditLog` row naming the agent.
- Limits: no approving verifications, no password access after handover, no profile edits once the worker has logged in.
- Honesty: OTP not connected — no auto phone badge; identity badge only after admin review; profiles without ID stay at L0, labeled exactly.

## Journey 3 — Employer posts a job and hires

**Goal:** fill a position with a screened candidate. **Entry:** `/business` → post a job.

| # | Step | Surface | System effect |
|---|---|---|---|
| 1 | Register organization | `/register` | `EmployerOrganization` + `OrganizationMember` (owner EMPLOYER_OWNER) |
| 2 | Optional employer verification | `/app/business/settings` | `VerificationRequest(EMPLOYER)`; required before bulk-hiring tools unlock |
| 3 | Compose job (type, pay, sub-city, skills) | `/app/business/jobs/new` | `Job(DRAFT)` → PUBLISHED after validation |
| 4 | Receive applications; screen through pipeline | `/app/business/jobs/[id]` | APPLIED → SHORTLISTED → INTERVIEWING → SKILLS_TESTED (optionally records `SkillsCheck`) → OFFERED |
| 5 | Hire and close | same | `Application` → HIRED; `Job` → CLOSED |

Applicant lists and match suggestions carry the disclaimer: Tatari never guarantees qualification, safety, or suitability.

## Journey 4 — Customer books a professional

| # | Step | Surface | System effect |
|---|---|---|---|
| 1 | Browse categories by sub-city | `/services`, `/browse` | Real profiles only; empty categories show "Be the first" CTAs |
| 2 | Submit service request | `/app/customer/requests/new` | `ServiceRequest(REQUESTED)` + disclaimer shown |
| 3 | Receive and accept a quotation | `/app/customer/requests/[id]` | `Quotation` rows → QUOTED; acceptance → ACCEPTED; `Booking` created and scheduled |
| 4 | Work happens offline; payment settled directly, optionally recorded | booking detail | Manual record requires counterparty confirmation; labeled "unconfirmed by provider" |
| 5 | Completion confirmed; review left | same | → COMPLETED (IN_PROGRESS/DISPUTED/CANCELLED in between); `Review` only after the confirmed booking |

## Journey 5 — Admin verifies identity

| # | Step | Surface | System effect |
|---|---|---|---|
| 1 | Verifier opens the queue | `/admin/verifications` | PENDING requests, oldest-first, type badges |
| 2 | View submitted document | detail view | Private bucket, short-lived access — never a public URL |
| 3 | Assess; request a retake if needed | detail view | Reviewer note stored |
| 4 | Decide | detail view | APPROVED → L2 badge; REJECTED with reason; worker notified either way |
| 5 | Decision logged | background | `AuditLog`: who, what, when, decision, reason |

## Journey 6 — Visitor waitlist / lead

| # | Step | Surface | System effect |
|---|---|---|---|
| 1 | Visitor lands on `/`, `/contact`, `/partners` | public site | Honest pre-launch state; no invented numbers or testimonials |
| 2 | Submits name + email/phone + message | lead form | `POST /api/v1/leads` → `LeadInquiry` (CONTACT/PARTNER/WAITLIST) |
| 3 | Rate-limited and validated | background | 429 with the standard error shape on abuse |
| 4 | Support follows up | `/admin/leads` | SUPPORT inbox with statuses; no lead dropped |

**Cross-journey guarantees:** real state transitions only; nothing simulated; the disclaimer rides every match or suggestion surface.
