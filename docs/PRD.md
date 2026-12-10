# TATARI (ታታሪ) — Product Requirements Document

**TATARI (ታታሪ)** — the unified skilled-workforce and services marketplace of Ethiopia, starting in Addis Ababa (11 sub-cities). Owner/developer: Joseph James. Taglines: EN "Your skill is your strength." · AM "ችሎታዎ ጥንካሬዎ ነው።" Mission: Transform skills into opportunities. Connect people. Build economic value. **ታታሪ** means "the hardworking one" — the product makes that effort visible, provable, and hireable. Status: Phase 0 planning, reflecting v0.1.

## 1. Problem

1. **Skilled workers are invisible.** Cleaners, masons, electricians, plumbers, carpenters, painters, welders, drivers, farm workers, technicians — many self-taught — rely on word of mouth, with no portable record of skill.
2. **Employers hire blind.** Construction firms, contractors, property managers and institutions staff crews through brokers and luck; one bad hire stalls a site.
3. **Customers cannot buy trust.** A household booking a one-off repair lets a stranger through the door with no way to check identity, skill, or reputation.

## 2. Vision

One bilingual (English/Amharic) marketplace where verified skill replaces the middleman: workers build a Work Passport they own; employers hire crews they can trust; customers book professionals with real records. Trust is **earned on-platform** through a verification ladder and reviews after confirmed transactions — never asserted by Tatari.

## 3. User groups

| Group | Who | Core jobs-to-be-done | Surfaces |
|---|---|---|---|
| Skilled workers | Tradespeople in 15 seeded categories, often self-taught, mostly mid-range Android | Register (or via a Tatari Agent), prove skill, get hired, build reputation | `/workers`, `/app/worker/*` |
| Businesses & employers | Construction firms, contractors, property managers, institutions | Post jobs, screen applicants, hire fast | `/business`, `/app/business/*` |
| Individual customers | Households booking a trusted professional | Describe a job, collect quotes, book, review | `/services`, `/app/customer/*` |

## 4. Scope — v1 vs later

Ships in v1: credentials login (username/email/phone + password), DB sessions, RBAC; 15-category / 11-sub-city taxonomy; jobs and the application pipeline; request → quotation → booking → review; verification queue + Skills Check records and badge UI; rule-based matching; admin panel, audit log, content, leads inbox.

Deferred: phone OTP (waits for a verified SMS provider); Telebirr/Chapa payments (stub adapters until merchant + regulatory verification); realtime messaging; LLM assistant (`AI_PROVIDER=none` default; rule-based retrieval ships); safety check-ins, referral activation, full team builder; programmatic SEO, PWA offline sync, Android wrap.

## 5. Feature list

### 5.1 Core marketplace
- Accounts and profiles for the three roles (feature-based modular monolith, Next.js 16, TypeScript strict).
- Job board: 7 types; DRAFT → PUBLISHED → PAUSED/CLOSED/FLAGGED. Applications: APPLIED → SHORTLISTED → INTERVIEWING → SKILLS_TESTED → OFFERED → HIRED.
- ServiceRequest (REQUESTED/QUOTED/ACCEPTED/IN_PROGRESS/COMPLETED/DISPUTED/CANCELLED) → Quotation → Booking → Review.
- Threads, notifications, leads, help center, FAQ, stories, trust center, pricing.

### 5.2 Signature features

| Feature | Description | Guardrail |
|---|---|---|
| Skills Check (L3) | Practical trial, scenario quiz, or portfolio + references (`SkillsCheck`) | Admin-reviewed; badge names what was checked |
| Badge ladder (L0–L4) | Unverified → phone → identity → skill → employer-endorsed | Never a guarantee of qualification or safety |
| Tatari Agents | Assisted registration for workers without smartphones; consent audited | Agent cannot verify identity; "Registered via Tatari Agent" label |
| Daily work board | Day-rate and short-gig listings | Same pipeline and disclaimers as all jobs |
| Team builder | Rule-based crew composition suggestions | Advisory only; never an endorsement |
| Work Passport QR | Scannable on-site profile summary | Only data the worker made public |
| Transparent matching | Score over skills, experience, distance, availability, type, pay + "Why this match" | Disclaimer on every match surface |
| Reputation integrity | Reviews only after confirmed transactions | No review without a real completed record |
| Safety check-in | Planned on-the-day check-in for booked jobs | Roadmap; no fake UI in v1 |
| Referral program | Rules in PlatformSetting | Off until configured; no promised rewards |

## 6. Non-functional requirements

- **Performance:** mobile-first, low-bandwidth, mid-range Android; Lighthouse mobile Performance ≥ 85, SEO 100.
- **Accessibility:** WCAG 2.1 AA across public and app surfaces.
- **Bilingual:** full EN/AM via the custom i18n provider; Amharic in Noto Sans Ethiopic.
- **Honest states:** "Be the first" empty states; sample data only behind `SEED_DEMO_DATA` (off in production); no dead buttons; no simulated payments.
- **Security:** secrets server-side only; scrypt hashing; DB-backed httpOnly sessions; Zod validation; audit logging.
- **Matching honesty:** the suitability disclaimer appears on every match surface.

## 7. Anti-exploitation safeguards

- **No upfront fees from workers.** Fees live in `PlatformSetting` (Super-Admin-editable, with history), charged to employers/bookings only.
- **Employer verification for bulk hiring.** Bulk posting tools unlock only after verification.
- **Report flow on every listing.** Jobs, profiles and stories feed moderation; disputes surface as a request status.
- **Payments recorded, never simulated.** Manual records require counterparty confirmation and stay labeled "unconfirmed by provider".

## 8. Success criteria (real data only)

1. Zero sample rows in production (`SEED_DEMO_DATA=false`); every profile, job and review is real.
2. Worker registration → first verified badge: measured and trending down quarter over quarter.
3. Employer time-to-hire (PUBLISHED → HIRED) tracked per job; reported honestly even if poor.
4. 100% of reviews attached to confirmed bookings — by construction.
5. Zero dead buttons, simulated payments, or unlabeled sample data in audits.
6. Lighthouse mobile Performance ≥ 85, Accessibility ≥ 95 on key pages.
7. Every match and quotation surface shows the required disclaimer.

## 9. Non-negotiable rules

No fake data; no dead buttons; no simulated payments; matches never guarantee qualification, safety or suitability (disclaimer wherever matches appear); secrets server-side only; mobile-first low-bandwidth; WCAG AA. These rules override any conflicting feature decision.
