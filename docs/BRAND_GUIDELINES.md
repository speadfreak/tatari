# TATARI (ታታሪ) — Brand Guidelines

> Designed & developed by Joseph James. Original work — every mark in this
> system is hand-authored geometry, not derived from any existing brand.

---

## 1. The story of the mark

**v3 — "Solar Orbit" (official identity, 2026-12)**

A custom, geometrically constructed **T monogram**: a monumental chamfered
crossbar (the horizon beam) over a bold architectural stem. A **rising sun** —
a half-disc sitting exactly on that beam, crowned by **five geometric rays** —
carries opportunity, hope and new beginnings. A refined **orbital ring** wraps
the stem and carries a single **Lalibela-diamond node**: workers, businesses
and customers orbiting one connected marketplace. It is deliberately
subordinate to the monogram. Under the base, three **tibeb ticks** —
green/gold/red, the Ethiopian weaving border motif — root the identity without
ever becoming a flag.

One mark, four readings, in order:

1. **The hardworking one** — ታታሪ: a monumental T, architectural and premium.
2. **Rising opportunity** — the sun on the horizon of hard work.
3. **The connected ecosystem** — one orbit, one marketplace, one node that is *you*.
4. **Ethiopian roots** — the tibeb base, quiet by design.

The wordmark is real vector lettering extracted from the self-hosted fonts —
Space Grotesk 700 for **TATARI**, Noto Sans Ethiopic 700 for **ታታሪ**
(`scripts/build-wordmark.py` → `src/components/brand/wordmark-paths.ts`) — so
the lockup never depends on a font being installed and stays crisp at every
resolution.

## 2. Construction

- Canvas: **64 × 64 units**, 0.5-unit snapping (strict grid).
- Crossbar (horizon beam): x 11→53 at y 20.5→27, chamfered bottom corners
  (2.4 units); sharp top corners — the horizon is exact.
- Stem: 7 units wide, y 27→49, monumental proportions (beam : stem = 6 : 1).
- Sun: half-disc r = 6.5 centred at (32, 20.5), flat side on the beam.
- Rays: 5 rects (3 × 3.8), fanned 0° / ±34° / ±68° about the sun centre.
- Orbital ring: ellipse rx 14 / ry 4.8 centred on the stem (32, 38), tilted
  −14°, stroke 1.5; the back half passes *behind* the monogram, the front half
  wraps *in front* of it. One diamond node (1.9 units) rides the ring.
- Tibeb base: three 3.2 × 2.6 ticks (green/gold/red) centred under the stem.
- No gradients inside the mark. No drop shadows. Flat, one-color readable.

## 3. Color

| Token | Hex | Use |
| --- | --- | --- |
| Imperial Gold | `#D9A321` | the sun + rays + orbit; site `--gold` (dark theme) |
| Deep imperial gold | `#B9830F` | gold on light surfaces (AA on paper) |
| Ethiopian Green | `#087A49` | tibeb base, left tick |
| Tibeb red | `#C23F27` | tibeb base, right tick |
| Ivory | `#F4F1EA` | the monogram on dark |
| Obsidian | `#101114` | the monogram on light; icon tiles |

- **Full color:** ivory (or obsidian) monogram + gold sun/orbit + tibeb ticks.
- **Mono:** everything one color (white / black / gold / on-gold). The tibeb
  ticks render in the same single color.
- Site tokens keep their semantic `--green`/`--red` for UI states; the tibeb
  accents above are brand constants of the mark itself.

## 4. Clear space & minimum sizes

- Clear space: keep the **height of the sun disc** (≥ 13 units) free on all
  sides.
- Minimum sizes: mark **16 px**, full lockup **96 px wide**, stacked lockup
  **64 px**.
- Below 48 px use the **bold small-size variant** (rays + orbit dropped; sun +
  beam + stem + tibeb base survive) — this is what `src/app/icon.svg` and the
  favicon ship. The orbit is a large-size detail by design.

## 5. Variants (all in `public/brand/` and as React components)

| File / component | Use |
| --- | --- |
| `tatari-mark.svg` · `<LogoMark />` | standalone emblem, color |
| `tatari-mark-on-light.svg` | emblem on paper backgrounds |
| `tatari-mark-mono-white/black/gold.svg` | one-color contexts |
| `tatari-mark-on-gold.svg` | reversed on gold surfaces |
| `tatari-logo-horizontal.svg` (+`-on-light`) | press/print horizontal lockup |
| `tatari-logo-stacked.svg` | press/print stacked lockup |
| `tatari-profile-icon.svg` | social media profile icon (square, obsidian) |
| `<LogoFull />` | horizontal lockup: emblem + TATARI + ታታሪ |
| `<LogoStacked />` | stacked lockup for splash / hero moments |
| `<Wordmark />` | wordmark only |
| `<LogoMark animated />` | reveal animation (preloader, hero) |
| `<VerifiedBadge />` | diamond-frame trust mark (Lalibela lattice + check) |
| `<TatariBadge level={n} />` | verification ladder in the forged-metal tile |

Lockups are **code-first** (`src/components/brand/logo.tsx` + generated
`wordmark-paths.ts`) so they inherit theme tokens and animate; raw SVGs are
exports for external use (print, press, social).

## 6. Animated logo

- **Reveal** (`animated` prop): the sun rises onto the beam → rays stagger in
  → the monogram settles → the tibeb base wipes green/gold/red → the orbit
  draws itself around the stem → the node pops → the wordmark fades into
  position. Runs once, transform/opacity only, fully disabled under
  `prefers-reduced-motion`. No continuous animation anywhere.

## 6b. Tatari Verified — the diamond-frame badge

- Nested **double lozenge** (the Lalibela lattice motif) framing a bold
  verification check — the same diamond that rides the orbit of the mark.
- Ships inside the forged-metal tile (`<TatariBadge />`, levels 0-4) and as
  a standalone inline mark (`<VerifiedBadge />`) next to names.
- Level 0 renders a dashed lozenge with no check — honest absence.

## 7. Do & don't

- ✅ Use mono when the mark sits on photography or busy scenes.
- ✅ Use the bold small-size variant below 48 px.
- ✅ Keep the orbit thin — it must never overpower the monogram.
- ❌ Never recolor the mark outside the token palette.
- ❌ Never outline the mark, add bevels, shadows or glows.
- ❌ Never rotate, skew or stretch; never add a flag color explosion.
- ❌ Never rebuild the mark in a different grid — it is code-first for a reason.
- ❌ Never render the wordmark as live text — use the vector paths.

## 8. Typography pairing

- **Display / wordmark source:** Space Grotesk (700; the vector wordmark bakes
  in a fixed 3-unit tracking) — engineered, geometric, reads "built".
- **Body:** Inter.
- **Ethiopic:** Noto Sans Ethiopic — ታታሪ line and all Amharic text; line-height
  ≥ 1.7 for Ethiopic passages (see `globals.css`).

## 9. Tone of voice

- EN: plain, proud, concrete. Short sentences. Never corporate filler.
- አማርኛ: ተመሳሳይ ኃይል — ንጹህ፣ እኩዬ፣ ተነሳሽነት ያለው።
- Both languages always visible together in brand moments (lockups, OG, splash).

## 9b. Official brand tagline

**"Your skill is your strength." — ችሎታዎ ጥንካሬዎ ነው።** (locked; restored by the
v3 identity brief, 2026-12)

The official tagline ships everywhere a single brand line is required:

- Site metadata (default title, description, OpenGraph, Twitter)
- The generated OG image (`src/app/opengraph-image.tsx`)
- The PWA manifest (`src/app/manifest.ts` — name + description)
- Email footers (`withBrandFooter` in `src/lib/notify.ts`)
- The preloader tagline (renders `common.tagline` from the i18n dictionaries)
- The footer, always EN + አማርኛ together

Secondary brand statement (print/press/OG eyebrow only): **WORK. GROW. ACHIEVE.**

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
- `public/splash/*.png` — iOS startup images (emblem + TATARI + ታታሪ + tibeb)

Static lockups: `node scripts/static-brand-svgs.mjs`.
Wordmark regeneration: `python3 scripts/build-wordmark.py`.
Icons: `npm run icons:generate`. Every asset is generated from one geometry —
the brand never forks.
