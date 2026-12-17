# Media credits — TATARI hero media

TATARI never uses random copyrighted images. Any photo or video used in the hero
(Option B upgrade slot) must be licensed for commercial use — e.g. Pexels,
Unsplash, CC0, or the owner's own footage — and **must be registered here**.

Until a licensed asset is configured (or an admin chooses `scene` mode), the
hero still layers the **code-generated cinematic scene** (SVG skyline, cranes,
worker silhouettes, canvas atmosphere — all drawn in code, no external media,
no license needed) **on top of** the licensed photo: photo mode keeps the SVG
worker crew, dust and embers above the photograph.

## Hero media slot

| Field | Where it is set |
| --- | --- |
| `hero_mode` | Super Admin → Settings → Experience (`scene` \| `photo` \| `video`) — default `photo` |
| `hero_media.url` | Super Admin → Settings → Experience form (the "bg pics link" setting) |
| `hero_media.poster` | video mode only — poster image URL |
| `hero_media.credit` | required — shown on the hero and listed below |
| `hero_media.license` | required — shown on the hero and listed below |
| `hero_media.avif` / `hero_media.webp` | optional — landscape AVIF/WebP srcsets (1920w + 1080w) |
| `hero_media.portraitUrl` | optional — separate phone crop (≤640px) |
| `hero_media.sourceUrl` | optional — provenance page of the asset |

The app refuses to render unattributed media: an override that is missing
credit or license falls back to the **bundled licensed pack** (below), and a
slot with no override at all uses that same bundled pack. Removing the
override in Super Admin restores it.

## Bundled licensed photo pack (shipped default)

Shipped in `/public/hero`, generated from the original by
`scripts/hero-photo.mjs`, and wired as `src/lib/hero-bundle.ts`:

| File | Size | Purpose |
| --- | --- | --- |
| `hero-1920.avif` / `hero-1920.webp` | 1920×1080 | desktop hero (AVIF ≈ 98 KB) |
| `hero-1080.avif` / `hero-1080.webp` | 1080×608 | small laptops / fallback |
| `hero-portrait-828.avif` / `hero-portrait-828.webp` | 828×1472 | phone crop (≤640px) |
| blur placeholder | 32px WebP data URI | instant LCP paint (`src/lib/hero-bundle.ts`) |

## Registered assets

<!-- Add one row per asset. Keep this table in sync with the admin form. -->

| Asset (url) | Type | Credit | License | Added |
| --- | --- | --- | --- | --- |
| https://commons.wikimedia.org/wiki/File:People_working_at_the_construction_site,_Addis_Abeba,_Ethiopia_07.jpg (bundled pack `/public/hero/*`) | Photo (landscape 16:9 crop + phone 9:16 crop from the 3456×4608 original) | Iwad22 (Wikimedia Commons) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) — modified (cropped) | 2026-12-18 |

Attribution is printed on the hero itself: "Photo: Iwad22 / Wikimedia Commons ·
CC BY-SA 4.0 (cropped)".

## Requirements for any new asset

1. License clearly allows commercial use (check the source site).
2. Video: 8–12s seamless loop, 1080p + 720p, mobile variant under 2.5MB,
   muted, `playsInline`, poster image provided, `preload="metadata"`.
3. Photo: AVIF/WebP preferred, responsive sizes, blur placeholder.
4. Registered in the table above **and** in the Super Admin experience form.
5. On Save-Data / 2g connections the app falls back to the code-generated
   scene automatically — no extra work needed.
