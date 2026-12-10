# TATARI (ታታሪ) — Brand Guidelines

> Designed & developed by Joseph James. Original work — every mark in this
> system is hand-authored geometry, not derived from any existing brand.

---

## 1. The story of the mark

**Concept 1 — "Rising Beam" (shipped default)**

A bold, geometric **T** for Tatari. The crossbar is a **steel construction
beam**; the sunrise rises **from the junction**, splitting the beam into two
segments. The stem is the built column. Stepped **tibeb weave ticks** sit
under the beam ends — a quiet nod to Ethiopian handwoven borders.

One mark, three readings, in order:

1. **Effort and craft** — a beam on a column: something built, something carried.
2. **Rising opportunity** — a sunrise over the horizon of a workday.
3. **Ethiopian roots** — tibeb weave ticks, never a flag explosion.

**ታታሪ** means "the hardworking one". The mark says the same thing without a word.

*(Concepts 2 "ታ Sun-Hand" and 3 "Diamond Gate" remain alternates — see
`/brand-preview`. Switching the entire site to another concept is a one-line
change in `src/components/site/logo.tsx`.)*

## 2. Construction

- Canvas: **64 × 64 units**, 4-unit modules.
- Corner radius: **2.5** on every bar — deliberate, consistent.
- Thinnest element: **3.5 units** (the weave ticks) — survives 16 px.
- The sun is a half-disc: center at the junction (32, 22), r = 8, rising above
  the beam line. It is the only warm accent in the mark.
- No gradients inside the mark. No drop shadows. No strokes thinner than 3.5.

## 3. Color

| Token | Hex | Use |
| --- | --- | --- |
| Gold (hero) | `#E8A317` | the sun, primary accents |
| Ethiopian green | `#1E9E5A` | left weave tick only |
| Warm red | `#D64A2F` | right weave tick only |
| Off-white ink | `#F4F1EA` | the beam + stem on dark |
| Charcoal | `#0B0D0C` | the beam + stem on light / backgrounds |

- **Full color:** ink bars + gold sun + green/red ticks (ticks are tiny — accents only).
- **Mono:** everything one color (white / black / gold / on-gold). The sun is
  never rendered in a second color in mono use.
- Light theme tokens swap gold for `#B9830F` (AA contrast on paper).

## 4. Clear space & minimum sizes

- Clear space: keep **¼ of the mark's width** (≥ 8 units at 32 px) free of any
  element on all sides.
- Minimum sizes: mark **16 px**, full lockup **96 px wide**, stacked lockup **64 px**.
- Below 48 px use the **bold small-size variant** (thicker bars, ticks removed)
  — this is what `src/app/icon.svg` and the favicon ship.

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

Lockups are **code-first** (`src/components/brand/logo.tsx`) so they inherit
theme tokens and animate; raw SVGs are exports for external use (print, press).

## 6. Animated logo

- **Draw-in** (`animated` prop): sun rises → beams grow outward → stem grows
  down → ticks pop. Used in the preloader and splash moments. Runs on
  transform/opacity only; fully disabled under `prefers-reduced-motion`.
- **Navbar hover:** the sun lifts 1.5 px — calm, no bounce.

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

- EN: plain, proud, concrete. "Your skill is your strength." Short sentences.
  Never corporate filler.
- አማማርኛ: ተመሳሳይ ኃይል — ንጹህ፣ እኩዬ፣ ተነሳሽነት ያለው። ("ችሎታዎ ጥንካሬዎ ነው።")
- Both languages always visible together in brand moments (lockups, OG, splash).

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
