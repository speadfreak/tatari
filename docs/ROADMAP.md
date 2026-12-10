# TATARI — Roadmap

Status is stated honestly: what is done, what is partial, what is pending. No phase is marked done on vibes.

| Phase | Scope | Status |
|---|---|---|
| Phase 0 | Planning docs, brand, stack decisions | ✅ Done (this document set) |
| Phase 1 | Foundation: monolith, auth, RBAC, schema, i18n, theming | ✅ Done in v0.1 |
| Phase 2 | Marketing site: all public pages, content, leads | ✅ Done in v0.1 |
| Phase 3 | Core marketplace: jobs, applications, requests→quotes→bookings→reviews, messaging | ✅ Done in v0.1 |
| Phase 4 | Trust layer | 🟡 Partial: verification queue + Skills Check records live; badge ladder UI live; identity doc storage private |
| Phase 5 | Admin panel | ✅ Done in v0.1 scope (dashboard, users, moderation, content, settings/flags, audit, leads) |
| Phase 6 | AI assistant | 🟡 Rule-based retrieval live (`AI_PROVIDER=none`), kill switch live; LLM provider pending key |
| Phase 7 | Hardening | 🔄 Ongoing: `tsc --noEmit` + `next build` CI gates today; Vitest/Playwright/Lighthouse in progress |

## Phase notes

**Phase 0 (done).** Requirements, journeys, architecture, schema, RBAC, API, security, testing, deployment, brand — this set. Owner: Joseph James.

**Phases 1–3 (done in v0.1).** Credentials auth (username/email/phone), 12-role RBAC, Prisma schema (29 models), EN/AM dictionaries, dark/light themes, 15 categories + 11 sub-cities seeded, full job and service-commerce lifecycles, threads/notifications, honest empty states everywhere.

**Phase 4 (partial).** Done: verification queue with IDENTITY/SKILL/EMPLOYER/AGENT types, Skills Check records, badge states that name exactly what was checked, assisted-registration consent + audit. Pending: phone L1 via verified SMS provider; employer-endorsed L4 automation; safety check-ins.

**Phase 5 (done in v0.1 scope).** Admin panel per `ADMIN_SPEC.md`; taxonomy manager is the one planned-but-unbuilt section, shown honestly as planned.

**Phase 6 (rule-based now).** `/api/ai/chat` retrieves from help articles/FAQs with sources, "AI-generated" labeling, escalation to support ticket. LLM integration starts only when `AI_PROVIDER` is set to a verified provider.

**Phase 7 (ongoing).** Current gates: TypeScript strict + production build. Planned: Vitest unit suite, Playwright critical flows, dead-link checker, Lighthouse CI budgets (Performance ≥ 85 mobile, A11y ≥ 95, SEO 100), load test.

## Post-launch sequence

Ordered by dependency, not ambition:

1. **Payments providers** (Telebirr, Chapa) — after owner verification of merchant accounts and regulatory requirements; `PaymentProvider` interface and webhook endpoint are designed (`API_SPEC.md`), stubs until then. Manual payment recording remains labeled "unconfirmed by provider".
2. **OTP via SMS provider** — unlocks phone L1 verification and OTP login; currently honest "pending provider" states.
3. **Realtime messaging** — WebSocket/SSE upgrade of existing `Thread`/`Message` models.
4. **PWA offline sync** — expand the minimal production-only service worker to offline-tolerant field use (draft applications, cached passport view).
5. **Android wrap (Capacitor/TWA)** — after PWA baseline is solid; low-bandwidth and mid-range Android remain the constraint.
6. **Programmatic SEO pages** — category × sub-city landing pages generated only from real data (no thin fake pages); gated on marketplace density so pages never render fabricated listings.
7. **Team builder full rollout** — crew composition suggestions with transparent reasons.
8. **Safety check-ins** — on-the-day check-in for booked jobs; designed, not in v1, no fake UI.
9. **Referral program** — activates only when configured in `PlatformSetting`; disabled by default.
10. **Work Passport QR expansion** — offline-verifiable summaries for on-site checks.

## Principles governing sequencing

1. **Trust before growth.** Verification, honest reviews, and disclaimers precede any acquisition push.
2. **Providers before features.** Payments/OTP ship only after provider verification — no simulated substitutes.
3. **Real data before pages.** SEO and story surfaces grow from real marketplace activity.
4. **Honesty over polish.** A feature that can't be real yet shows a pending state, not a fake one.
5. **Worker dignity always.** No dark patterns pushing workers into fees or exposure; free to join, free to apply, forever.

## Explicitly not promised

- Dates. Each phase above moves when its dependency clears.
- A specific LLM vendor, SMS vendor, or payment rails until contracts are verified.
- Metrics targets beyond the measurable criteria in `PRD.md`.
