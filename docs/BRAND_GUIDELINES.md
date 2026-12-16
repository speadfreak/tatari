# TATARI (ታታሪ) — Brand Guidelines

> Designed & developed by Joseph James. Original work — every mark in this
> system is hand-authored geometry, not derived from any existing brand.

---

## 1. The story of the mark

**Concept 4 — "Girder Sunrise" (shipped default, v2 refinement, 2026-12)**

A bold, geometric **T** for Tatari, drawn as a **real steel girder**: the
crossbar is a beam with **chamfered ends**, the stem is a bolder web, and the
stem lands on a **chamfered base flange** — a foundation plate. The sun is a
**stepped half-disc** (two tiers, a Lalibela-step profile) rising from behind
the beam, crowned by **five short rays** that stay legible at 16 px. Under
the base runs a thin **green/gold/red foundation stripe** — the only flag
reference, quiet by design.

One mark, three readings, in order:

1. **Effort and craft** — a girder on its flange: something built, something carried.
2. **Rising opportunity** — a sunrise over the horizon of a workday.
3. **Ethiopian roots** — the stepped sun and the foundation stripe, never a flag explosion.

**ታታሪ** means "the hardworking one". The mark says the same thing without a word.

*(v1 "Rising Beam" is kept as concept 1 for comparison; "ታ Sun-Hand",
"Diamond Gate" and the v2 alternates "Crested Girder" / "Twin Flange" remain
available — see `/brand-preview`. Switching the entire site to another
concept is a one-line change in `src/components/site/logo.tsx`.)*

## 2. Construction

- Canvas: **64 × 64 units**, 0.5-unit snapping (strict grid).
- Chamfers: **3 units** on the crossbar, **2.5** on the base flange — steel
  end-cuts, never rounded pills.
- Stepped sun: lower tier x 22→42 at y 18→22, dome r = 7 centred at (32, 18);
  apex at y = 11. Rays: 5 rects, 3 × 4 units, fanned ±60° about the sun centre.
- Thinnest element: the **foundation stripe** (2 units) — it sits directly on
  the grid and survives 16 px.
- No gradients inside the mark. No drop shadows. No strokes thinner than 2.

## 3. Color

| Token | Hex | Use |
| --- | --- | --- |
| Gold (hero) | `#E8A317` | the sun + rays, primary accents |
| Ethiopian green | `#1E9E5A` | foundation stripe, left segment only |
| Warm red | `#D64A2F` | foundation stripe, right segment only |
| Off-white ink | `#F4F1EA` | the girder on dark |
| Charcoal | `#0B0D0C` | the girder on light / backgrounds |

- **Full color:** ink girder + gold stepped sun + green/gold/red stripe (the
  stripe is thin — accents only).
- **Mono:** everything one color (white / black / gold / on-gold). The sun is
  never rendered in a second color in mono use.
- Light theme tokens swap gold for `#B9830F` (AA contrast on paper).

## 4. Clear space & minimum sizes

- Clear space: keep **¼ of the mark's width** (≥ 8 units at 32 px) free of any
  element on all sides.
- Minimum sizes: mark **16 px**, full lockup **96 px wide**, stacked lockup **64 px**.
- Below 48 px use the **bold small-size variant** (thicker girder, rays
  removed) — this is what `src/app/icon.svg` and the favicon ship.

## 5. Variants (all in `public/brand/` and as React components)

| File / component | Use |
| --- | --- |
| `tatari-mark.svg` · `<LogoMark />` | icon-only, color |
| `tatari-mark-on-light.svg` | icon-only on paper backgrounds |
| `tatari-mark-mono-white/black/gold.svg` | one-color contexts |
| `tatari-mark-on-gold.svg` | reversed on gold surfaces |
| `<LogoFull />` | horizontal lockup: mark + TATARI + ታታሪ |
| `<LogoStacked />` | stacked lockup for splash / hero moments |
| `<Wordmark />` | wordmark only |
| `<LogoMark animated />` | draw-in animation (preloader, hero) |
| `<VerifiedBadge />` | diamond-frame trust mark (Lalibela lattice + check) |
| `<TatariBadge level={n} />` | verification ladder in the forged-metal tile |

Lockups are **code-first** (`src/components/brand/logo.tsx`) so they inherit
theme tokens and animate; raw SVGs are exports for external use (print, press).

## 6. Animated logo

- **Draw-in** (`animated` prop): sun rises → rays fan out staggered → beam
  draws in → stem grows down → flange lands → foundation stripe wipes
  green/gold/red. Used in the preloader and splash moments. Runs on
  transform/opacity only; fully disabled under `prefers-reduced-motion`.
- **Navbar hover:** the sun lifts 1.5 px — calm, no bounce.

## 6b. Tatari Verified — the diamond-frame badge

- Nested **double lozenge** (the Lalibela lattice motif) framing a bold
  verification check — original geometry on the same 64-unit grid.
- Ships inside the forged-metal tile (`<TatariBadge />`, levels 0-4) and as
  a standalone inline mark (`<VerifiedBadge />`) next to names.
- Level 0 renders a dashed lozenge with no check — honest absence.

## 7. Do & don't

- ✅ Use mono when the mark sits on photography or busy scenes.
- ✅ Use the bold small-size variant below 48 px.
- ❌ Never recolor the mark outside the token palette.
- ❌ Never outline the mark, add bevels, shadows or glows.
- ❌ Never rotate, skew or stretch; never add a flag color explosion.
- ❌ Never rebuild the mark in a different grid — it is code-first for a reason.

## 8. Typography pairing

- **Display / wordmark:** Space Grotesk (700, tracking +0.14em for the
  wordmark) — engineered, geometric, reads "built".
- **Body:** Inter.
- **Ethiopic:** Noto Sans Ethiopic — ታታሪ line and all Amharic text; line-height
  ≥ 1.7 for Ethiopic passages (see `globals.css`).

## 9. Tone of voice

- EN: plain, proud, concrete. Short sentences. Never corporate filler.
- አማማርኛ: ተመሳሳይ ኃይል — ንጹህ፣ እኩዬ፣ ተነሳሽነት ያለው።
- Both languages always visible together in brand moments (lockups, OG, splash).

## 9b. Official brand tagline

**"Your skill is your treasure." — ችሎታዎ ሀብትዎ ነው።** (effective 2026-12)

The official tagline replaces "Your skill is your strength." everywhere a
single brand line is required:

- Site metadata (default title, description, OpenGraph, Twitter)
- The generated OG image (`src/app/opengraph-image.tsx`)
- The PWA manifest (`src/app/manifest.ts` — name + description)
- Email footers (`withBrandFooter` in `src/lib/notify.ts`)
- The preloader tagline (renders `common.tagline` from the i18n dictionaries)
- The footer, always EN + አማርኛ together

Rules:

- Never shorten to a partial translation; the pair EN/አማርኛ ships as one unit.
- Never add claims of guaranteed income, guaranteed hiring or guaranteed speed.
- The hero headline remains the rotating slogan system
  ("Your skill is your [strength / money / treasure / future / pride / freedom.]")
  — the tagline is the fixed brand line for metadata, print and comms.
- Slogan words and section taglines are editable in Super Admin → Settings
  (`hero_slogans`, `section_taglines` PlatformSettings) with audit-tracked
  change history; EN/AM parity is enforced at save time on both sides.

## 9c. Section taglines (audience lines)

| Audience | EN | አማርኛ |
| --- | --- | --- |
| Quick Jobs | Work that can't wait. | ስራ ሳይዘገይ። |
| Workers | Free forever. Built for your hands. | ለሰራተኞች ሁልጊዜ ነፃ። |
| Employers | The right hands, right when you need them. | ትክክለኛ ባለሙያ፣ በሚፈልጉት ጊዜ። |
| Customers | Skilled pros, one tap away. | ባለሙያ በአንድ ንክኪ። |
| Tatari Verified | Proof of skill. | የክህሎት ማረጋገጫ። |
| Agents | Bring everyone in. | ሁሉንም እናስገባ። |
| Investors & Partners | Infrastructure for skilled work in Ethiopia. | ለክህሎት ሥራ መሠረተ ልማት። |

They render in each page hero (TaglineBand), page metadata descriptions and
the relevant cards. Native review status: docs/I18N_REVIEW.md.

## 10. Icon system map

`scripts/generate-icons.mjs` renders from the same mark:

- `src/app/icon.svg` — browser tabs (prefers-color-scheme aware)
- `public/favicon.ico` — 16/32/48
- `public/apple-touch-icon.png` — 180×180 solid
- `public/icons/icon-192|512.png` — PWA
- `public/icons/maskable-512.png` — mark inside 80% safe zone
- `public/icons/mstile-144.png` — Windows tile
- `public/safari-pinned-tab.svg` — monochrome mask icon
- `public/splash/*.png` — iOS startup images

Regenerate: `npm run icons:generate`. Every asset is generated from one SVG —
the brand never forks.
