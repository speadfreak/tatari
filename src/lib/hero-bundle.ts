import type { HeroMedia } from "./experience";

/**
 * The bundled licensed hero photo pack — shipped in /public/hero and
 * generated from the 3456x4608 original by scripts/hero-photo.mjs.
 *
 * License: CC BY-SA 4.0 — photographer Iwad22, via Wikimedia Commons.
 *   Source page: https://commons.wikimedia.org/wiki/File:People_working_at_the_construction_site,_Addis_Abeba,_Ethiopia_07.jpg
 *   "People working at the construction site, Addis Abeba, Ethiopia 07",
 *   cropped to a 16:9 landscape band (1920w + 1080w) and a full-height
 *   9:16 phone band (828w). Credit is shown on the hero itself and
 *   recorded in docs/MEDIA_CREDITS.md (required by that doc).
 *
 * The admin "bg pics link" setting overrides this pack when a custom
 * media JSON is stored; without an override the site ships with this
 * licensed pack in photo mode — never an uncredited image.
 */
export const BUNDLED_HERO_MEDIA: HeroMedia = {
  url: "/hero/hero-1080.webp",
  avif: "/hero/hero-1920.avif 1920w, /hero/hero-1080.avif 1080w",
  webp: "/hero/hero-1920.webp 1920w, /hero/hero-1080.webp 1080w",
  portraitAvif: "/hero/hero-portrait-828.avif 828w",
  portraitWebp: "/hero/hero-portrait-828.webp 828w",
  portraitUrl: "/hero/hero-portrait-828.webp",
  blur: "data:image/webp;base64,UklGRnAAAABXRUJQVlA4IGQAAABwBACdASogABIAPwF4r1CrKCQisBgIAWAgCWUAtsg0CsgfvaHVaOOFNW16YAD+EOaGTG6y4nR+0BwTkU8LScnShMkVXgQLZsU4gpanvlenZb5mx8hO2gqWzcvvemht9Rrl9wAA",
  poster: "",
  credit: "Photo: Iwad22 / Wikimedia Commons",
  license: "CC BY-SA 4.0 (cropped)",
  sourceUrl:
    "https://commons.wikimedia.org/wiki/File:People_working_at_the_construction_site,_Addis_Abeba,_Ethiopia_07.jpg",
};
