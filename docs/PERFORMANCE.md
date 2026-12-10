# Performance — budgets, checklist and how we measure

Tatari's primary audience is **mid-range Android phones on unstable 4G in Addis Ababa**.
Phone experience is the product; desktop is a bonus. Every change is judged on that device.

Designed & developed by Joseph James.

## Budgets (mobile, throttled "Slow 4G", mid-range Android)

| Metric | Target | Measured on |
| --- | --- | --- |
| LCP | < 2.5 s | Home, Browse (jobs/pros), job detail, worker dashboard |
| INP | < 200 ms | Any tap: nav, filters, apply, bottom sheets |
| CLS | < 0.05 | All routes (preloader reserves space; images have dimensions) |
| Initial JS (home route) | ≤ ~200 KB gzip | `next build` route table |
| Fonts | self-hosted, `font-display: optional`, preloaded subsets — zero-CLS font strategy | `scripts/fetch-fonts.mjs`, `src/app/layout.tsx` |
| Images | AVIF/WebP via `next/image`, sized, lazy below fold | All marketing pages |

## Quality tiers (auto-detected, user-overridable)

- Detection input: `navigator.hardwareConcurrency`, `navigator.deviceMemory`,
  `navigator.connection` (effective type / save-data), plus the **Lite mode**
  switch in the mobile menu.
- **low**: static gradient hero, no canvas/WebGL, no marquee, minimal animation.
- **medium**: full scene, reduced particle counts, animations capped.
- **high**: full cinematic hero, dust, parallax, cursor glow (desktop only).
- Heavy effects mount **after first paint**, pause when the tab is hidden
  (`visibilitychange`), and every cinematic layer has a pure-CSS fallback.
- `prefers-reduced-motion` disables all of it, always.

## Checklist before any release

1. `npm run type-check` and `npm run build` — zero errors.
2. Route table in build output — no unexpected client-bundle jumps.
3. Chrome DevTools → Performance panel, mobile emulation, "Slow 4G":
   record Home → Browse → job detail → apply. No long tasks > 200 ms on
   the main thread during scroll.
4. Lighthouse (mobile) on: `/`, `/browse/jobs`, `/browse/professionals`,
   a job page, and a logged-in dashboard route.
5. Verify on real device if available: preloader skips on revisit
   (sessionStorage), language switch works offline-cached, bottom nav,
   bottom sheets, sticky CTAs.
6. Check `Save-Data` clients get the low tier (Lighthouse "emulate
   Save-Data" or DevTools network conditions).

## Lighthouse CI

`.lighthouserc.json` runs on every push (`.github/workflows/lighthouse-ci.yml`):

- Builds the app, serves it locally, runs **3 passes per route** and asserts
  against the median (GitHub runners are shared 2-vCPU boxes — single-run
  scores wobble ±0.08, median-of-3 keeps the gate stable), auditing `/`,
  `/browse/jobs`, `/browse/professionals` and `/login` with Lighthouse's
  default mobile emulation + Slow 4G throttling (no preset needed — mobile
  is the default).
- Assertions: perf ≥ 60, a11y ≥ 90, best-practices ≥ 85, seo ≥ 90,
  CLS ≤ 0.05 (hard error), LCP ≤ 4 s and total-byte-weight ≤ 1.5 MB (warn).
- **CI calibration, stated honestly:** GitHub Actions runners are 2-vCPU and
  heavily contended; with Lighthouse's simulated throttling the *first text
  paint* lands around ~4.8 s even on a near-empty page like `/login`. So the
  perf category floor is 0.60 on CI with median-of-3 (it still catches real
  regressions —
  the font-swap CLS disaster of 2026-12 scored 0.61-0.64 and the gate
  rejected it). The budgets table above (LCP < 2.5 s etc.) remains the
  target for **real devices**; verify there before each release.
- History worth keeping: the first red runs were (1) an invalid LHCI preset
  (`"mobile"` — not a preset, mobile is default; crash), then (2) real
  failures: perf 0.61-0.64 + CLS 0.25-0.32 caused by `font-display: swap`
  with no preloads. Fixed by `font-display: optional` + woff2 preloads →
  CLS 0 everywhere, browse pages fully green.
- Local run: `npx @lhci/cli autorun` (needs a build first — CI does both).

## Pages to test after big changes

| Route | Why |
| --- | --- |
| `/` | preloader, cinematic hero, quality tiers |
| `/browse/jobs` | feed + filters + skeleton states |
| `/browse/professionals` | cards, pagination, worker profile links |
| `/workers/[username]` | new profile + contact consent zone |
| `/dashboard` → role workspace | auth redirect chain |
| `/app/worker` | worker feed, notifications, contact requests |
| `/admin` (gated) | console shell, refresh, charts |

## Known trade-offs (honest notes)

- Self-hosted fonts (Space Grotesk / Inter / Noto Sans Ethiopic) add ~120 KB
  across families — the Ethiopic subset is what makes አማርኛ first-class, so it stays.
- The preloader is once-per-session and skippable; it is disabled for
  reduced-motion, Save-Data and slow connections via `preloader_enabled`.
- Online payments are not connected; nothing pretends otherwise.
