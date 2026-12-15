# TECH_DEBT — tracked, dated, honest

| ID | Item | Severity | Added | Notes |
|---|---|---|---|---|
| T1 | Admin TOTP 2FA (authenticator app flow + recovery codes) | Medium | 2026-12 | Lockout shipped (S2); TOTP needs owner decision on enrollment UX |
| T2 | `gitleaks` in CI + one-off full-history scan | Medium | 2026-12 | Working tree clean; history scan needs CI run |
| T3 | zod v3→v4 upgrade (5 high advisories in edge APIs) | Medium | 2026-12 | Not reachable via current schemas; dedicated change + full test pass |
| T4 | Visual overlap audit at 320/390/430px (nav, chat launcher, back-to-top, sticky CTAs) + keyboard-covering check on Quick Post | Medium | 2026-12 | Needs real browser screenshots — sandbox lacks one; Lighthouse CI runs, visual check pending |
| T5 | Employer reliability ledger (no-show history on employer side) | Medium | 2026-12 | Currently report-based + admin review |
| T6 | Playwright E2E suite (Quick Post → claim → confirm → complete; agent claim; language switch; AI flow with LLM stubbed) | Medium | 2026-12 | Specs to be written with browser install; sandbox cannot run browsers this session |
| T7 | SSE/push live updates for claim screens (currently: countdown polling + cron sweep + refresh) | Low | 2026-12 | Polling fallback is the honest baseline; SSE adapter when traffic justifies |
| T8 | PostGIS / geohash geo-index (currently: indexed text filters + Haversine in matcher) | Low | 2026-12 | Fine at pilot scale; switch when >10k active workers |
| T9 | SMS provider selection for Ethiopia ( Ethio Telecom SMS API / Twilio / Africa's Talking — needs a test number before claiming support) | High (for OTP) | 2026-12 | Adapter interface exists; honest "not connected" until tested with real numbers |
| T10 | AI: real-cost reconciliation vs estimate; prompt-injection eval corpus per feature | Low | 2026-12 | Estimates labeled as estimates in /admin/ai |
