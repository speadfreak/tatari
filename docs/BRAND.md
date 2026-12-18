# TATARI — Brand Identity

Owner & developer credit: **Joseph James**. All brand decisions below are the working standard for v0.1; the owner may amend via this document.

## 1. Name

**ታታሪ (TATARI)** means "the hardworking one" — an Amharic word for someone whose effort never stops. The name honors the workers the platform exists for; it is never used as a joke, a slang gag, or a discount-brand cue. English rendering is always "TATARI" in caps or "Tatari" in sentence case, never "Tatari.com" in brand contexts.

## 2. Taglines

**Primary (locked):**
- EN: **"Your skill is your strength."**
- AM: **"ችሎታዎ ጥንካሬዎ ነው።"**

**Alternates (owner to choose; Amharic drafts to be proofread by a native speaker before launch):**

| # | EN | AM draft |
|---|---|---|
| 1 | Every skill opens a door. | እያንዳንዱ ችሎታ በር ይከፍታል። |
| 2 | Find work. Find trust. | ሥራ አግኝ። እምነት አግኝ። |
| 3 | The hardworking one rises. | ታታሪ ይውጣል። |

Mission line (footer/about): *Transform skills into opportunities. Connect people. Build economic value.*

## 3. Color tokens

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0B0D0C` | Dark smoky theme background |
| `surface-1` | `#141816` | Cards, navbars |
| `surface-2` | `#1C211E` | Elevated surfaces, dialogs |
| `gold` | `#D9A321` | Imperial Gold — primary accent, CTAs, links, badge highlights, the mark's sun & orbit |
| `green` | `#1E9E5A` | Ethiopian green — success, verified states |
| `red` | `#D64A2F` | Warm red — sparing use only (errors, disputes) |
| `text-primary` | `#F4F1EA` | Primary text on dark |
| `text-muted` | `#A9B0AB` | Secondary text on dark |
| `paper` | `#FAF7F0` | Light paper theme background (toggle) |

Rules: Ethiopian flag colors (green/red/gold) appear as **accents only**, never as a flag banner or full-bleed stripe. Gold is the brand voice; red is quiet. Both themes meet WCAG AA contrast for body text.

## 4. Typography (self-hosted)

| Face | Role |
|---|---|
| Space Grotesk | Display — headlines, hero statements, badge numerals |
| Inter | Body — UI, forms, long-form text |
| Noto Sans Ethiopic | All Amharic strings; EN/AM switcher never substitutes a fallback that breaks Ethiopic glyphs |

Latin and Ethiopic strings are never forced into the same size scale blindly — line-height and letter-spacing for Ethiopic are tuned separately.

## 5. Voice & tone

- **Honor workers.** A mason is "a skilled mason", never "cheap labor", "unskilled", "gig worker", or "manpower". Skill language is specific and respectful.
- **Plain and direct.** Short sentences. Amharic-first thinking where the audience is Amharic-speaking; translations are real, not machine-literal.
- **Honest always.** We say "verification pending" instead of implying trust; we say "unconfirmed by provider" for payments; we label AI output.
- **Never desperate.** No urgency dark patterns ("only 2 slots left!"), no fake counters, no invented testimonials.

Banned phrases: "cheap labor", "unskilled workers", "labor supplier", "hire anyone fast". Preferred: "skilled professionals", "verified skills", "fair work".

## 6. Tibeb motif usage

Tibeb-inspired SVG dividers are a structural signature, used as:

1. Section dividers between major marketing sections (one per page section, never stacked).
2. Thin border accents on hero cards and the badge.
3. Legal/content pages may use a single header divider.

Never: animated without a `prefers-reduced-motion` guard, used as background noise behind text, recolored outside brand tokens, or stretched/distorted.

## 7. Badge look (verification ladder)

The Tatari Badge is a compact gold-ringed chip (Level numeral in Space Grotesk) that always states **exactly what was checked**:

- L0 Unverified — neutral gray ring
- L1 Phone verified — green tick + "Phone" (pending SMS provider: labeled honestly)
- L2 Identity verified — green + "Identity"
- L3 Skill verified — gold ring + check method name ("Practical trial" / "Scenario quiz" / "Portfolio + references")
- L4 Employer-endorsed — gold + org name

The badge never implies safety, quality, or a guarantee; the matching disclaimer accompanies any surface where badges influence a decision.

## 8. Microcopy examples

| Context | Copy |
|---|---|
| Empty jobs list | "No jobs here yet. Be the first to post one." |
| Empty professionals list | "No professionals in this category yet. Are you one? Create your free profile." |
| Match surface | "Matches are suggestions based on skills, location, and availability. Tatari does not guarantee qualification, safety, or suitability." |
| AI assistant | "AI-generated answer based on our help articles. Not sure? Escalate to our support team." |
| Manual payment record | "Recorded manually. Not confirmed by a payment provider." |
| Sample data | "Sample data — shown only in demo mode." |
| Agent-registered profile | "Registered via Tatari Agent." |

## 9. Logo — v3 "Solar Orbit"

The mark (see docs/BRAND_GUIDELINES.md for full construction):

- **Emblem** — monumental chamfered-T monogram, rising sun on the horizon beam, orbital ring with one Lalibela-diamond node, green/gold/red tibeb ticks at the base.
- **Wordmark** — vector lettering extracted from Space Grotesk 700 (TATARI) + Noto Sans Ethiopic 700 (ታታሪ); never a font-dependent render.
- **Variants** — color (theme-aware), mono (one color), onGold; horizontal lockup, stacked lockup, standalone emblem, app icon, favicon, profile icon (all in `public/brand/` + regenerated by `scripts/`).
- Clear space: height of the sun disc on all sides. Minimum size: 24px height digital; favicon uses the bold variant (rays + orbit dropped).
- Don'ts: no gradient fills, no flag-stripe logo, no outline-only on busy photos, no distortion, no placing red-on-green, never let the orbit overpower the monogram, never redraw the wordmark with live text.

## 10. Footer credit (required)

Every page footer carries, permanently:

**"Designed & developed by Joseph James."**

This credit is part of the brand contract — removing it in any build, theme, or export is a release blocker.
