# TATARI — Testing Strategy

This document states honestly what exists today versus what is planned. Nothing here claims coverage that isn't real.

## 1. What exists now

| Gate | Detail |
|---|---|
| `tsc --noEmit` | TypeScript strict mode across the codebase; CI must pass |
| `next build` | Production build as the second CI gate; fails on server/action/type errors |
| Manual E2E checklist | Owner runs the critical flows below before each release |
| Review discipline | Every change reviewed against the non-negotiable rules (no fake data, no dead buttons, disclaimers present) |

### 1.1 Manual E2E checklist (critical flows)

| # | Flow | Expected result |
|---|---|---|
| 1 | Register worker (email) → complete profile → apply to job | Application visible as APPLIED to both sides |
| 2 | Register employer → post job → move applicant through pipeline → HIRED | Status transitions valid; notifications fired; job closable |
| 3 | Customer request → receive quote → accept → booking → complete → review | Review accepted only after confirmed completion; disclaimer shown at request and match surfaces |
| 4 | Admin verifies identity (approve + reject paths) | Badge updates; rejection reason delivered; audit rows written |
| 5 | Language switch EN ↔ AM on public + app pages | Dictionaries swap; Amharic renders in Noto Sans Ethiopic; no layout breakage |
| 6 | Empty state audit on fresh DB (SEED_DEMO_DATA off) | All lists show honest empty states with "Be the first" CTAs; zero fabricated rows |
| 7 | Dead-button sweep | Every rendered control performs its action; planned features render as honest pending states, not disabled fakes |
| 8 | Rate limit smoke | Leads and AI chat return 429 with the standard error shape when hammered |
| 9 | RBAC spot checks | WORKER hitting `/admin` is redirected; MODERATOR cannot open settings; cross-ownership edits fail |

## 2. What is planned (and why it matters)

### 2.1 Vitest unit tests

| Target | Assertions |
|---|---|
| Matching engine | Score ordering over skills/experience/distance/availability/employment-type/pay; identical inputs → identical scores; "Why this match" reasons generated for every scored factor |
| Fee calculation | Reads `PlatformSetting`; correct amounts; super-admin changes reflected; zero-fee config valid |
| RBAC denials | Generated from `RBAC_MATRIX.md`: every ❌ role × capability pair denied server-side |
| Validation schemas | Zod schemas accept/reject boundary cases (phone formats, message lengths, Amharic strings) |
| Status machines | Illegal transitions rejected (e.g., REJECTED → OFFERED; REQUESTED → COMPLETED) |
| i18n completeness | `en.ts` and `am.ts` key sets identical; missing keys fail the test |
| No-fake-data guard | Seed with `SEED_DEMO_DATA=false` produces exactly taxonomy + locations + settings + super admin; `isSample` rows never enter match pools |

### 2.2 Playwright E2E

| Scenario | Path |
|---|---|
| signup → apply | Worker registration through application |
| post → hire | Employer job through pipeline to HIRED |
| book → review | Customer request through review (review blocked pre-completion) |
| admin verify | Verifier approves/rejects from the queue |
| language switch | EN↔AM across public and app surfaces |

Tests run against an isolated database with clearly-labeled fixtures; production data is never a test target; fixtures are `isSample`-marked so the no-fake-data audit remains true.

### 2.3 Automated checks

- **Dead-link checker:** crawler validates internal links and dictionary-referenced routes each CI run.
- **Lighthouse CI thresholds:** mobile Performance ≥ 85, Accessibility ≥ 95, SEO 100, Best Practices ≥ 90 on key public pages (`/`, `/workers`, `/services`, `/pricing`). Failures block merge once live.
- **CI order:** `tsc --noEmit` → `next build` → unit → E2E → Lighthouse (as they come online; the first two run today).

## 3. Testing principles

1. **Honest coverage.** This doc mirrors reality; gaps are listed, not hidden.
2. **Test the disclaimers.** The match disclaimer, AI labeling, and payment-unconfirmed labels are asserted in E2E like any feature — honesty is testable.
3. **Test denials, not just allowances.** RBAC and ownership tests prove what must not happen.
4. **Fixtures ≠ fake production data.** Sample data lives only in test/demo environments behind the flag; production seeds stay taxonomy + settings + super admin.
5. **Manual checklist retires only when automated.** Each checklist row maps to a future automated test; the row is removed only when that test exists and passes in CI.

## 4. Current gaps (tracked)

1. No automated unit or E2E suite yet — manual checklist carries the load.
2. Rate limiting is in-memory; tests for it will need a deterministic clock or Redis abstraction.
3. Lighthouse CI not wired; current budgets are audited manually.
4. Load testing pending until after first real traffic patterns exist.
