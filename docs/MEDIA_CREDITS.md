# Media credits — TATARI hero media

TATARI never uses random copyrighted images. Any photo or video used in the hero
(Option B upgrade slot) must be licensed for commercial use — e.g. Pexels,
Unsplash, CC0, or the owner's own footage — and **must be registered here**.

Until a licensed asset is configured, the hero runs on the **code-generated
cinematic scene** (SVG skyline, cranes, worker silhouettes, canvas atmosphere —
all drawn in code, no external media, no license needed).

## Hero media slot

| Field | Where it is set |
| --- | --- |
| `hero_mode` | Super Admin → Settings → Experience (`scene` \| `photo` \| `video`) |
| `hero_media.url` | Super Admin → Settings → Experience form |
| `hero_media.poster` | video mode only — poster image URL |
| `hero_media.credit` | required — shown on the hero and listed below |
| `hero_media.license` | required — shown on the hero and listed below |

The app refuses to render photo/video heroes unless **credit and license** are
present; it silently falls back to the code-generated scene.

## Registered assets

<!-- Add one row per asset. Keep this table in sync with the admin form. -->

| Asset (url) | Type | Credit | License | Added |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

## Requirements for any new asset

1. License clearly allows commercial use (check the source site).
2. Video: 8–12s seamless loop, 1080p + 720p, mobile variant under 2.5MB,
   muted, `playsInline`, poster image provided, `preload="metadata"`.
3. Photo: AVIF/WebP preferred, responsive sizes, blur placeholder.
4. Registered in the table above **and** in the Super Admin experience form.
5. On Save-Data / 2g connections the app falls back to the code-generated
   scene automatically — no extra work needed.
