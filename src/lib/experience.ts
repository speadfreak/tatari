import { prisma, safeDb } from "@/lib/db";
import { BUNDLED_HERO_MEDIA } from "./hero-bundle";
import {
  DEFAULT_SLOGANS,
  DEFAULT_SECTION_TAGLINES,
  parseSlogans,
  parseSectionTaglines,
  SECTION_TAGLINE_KEYS,
  type SloganItem,
  type SectionTagline,
  type SectionTaglineKey,
} from "./slogans";

/**
 * Experience configuration — the Super Admin "Experience settings".
 *
 * Values live in two tables:
 *  - FeatureFlag  (boolean toggles, manageable from /admin/settings)
 *  - PlatformSetting (JSON-encoded values: hero_mode, hero_media, motion_quality)
 *
 * Everything degrades gracefully: when the database is not connected the
 * defaults below apply, so the site renders identically on Vercel before
 * Neon is wired up. Defaults are honest — media-dependent hero modes fall
 * back to the code-generated scene until licensed media is configured.
 */

export type HeroMode = "scene" | "photo" | "video";
export type MotionQuality = "auto" | "high" | "medium" | "low";

export type HeroMedia = {
  /** Universal raster fallback (webp/jpg) — the <img> inside <picture>. */
  url: string;
  /** Video mode only — poster image URL. */
  poster: string;
  /** Required honesty fields — media never renders without them. */
  credit: string;
  license: string;
  /** Optional AVIF/WebP srcsets for the landscape band ("a 1920w, b 1080w"). */
  avif?: string;
  webp?: string;
  /** Optional separate phone crop (portrait band). */
  portraitAvif?: string;
  portraitWebp?: string;
  portraitUrl?: string;
  /** Optional tiny blur placeholder as a data URI (LCP background). */
  blur?: string;
  /** Optional provenance link (source page of the asset). */
  sourceUrl?: string;
  /** Optional original filename for device uploads (admin display). */
  sourceName?: string;
};

export type ExperienceConfig = {
  preloader: boolean;
  cinematicHero: boolean;
  daySequence: boolean;
  categoryMarquee: boolean;
  cursorGlow: boolean;
  motionQuality: MotionQuality;
  heroMode: HeroMode;
  heroMedia: HeroMedia | null;
};

const EXPERIENCE_FLAGS = [
  "preloader_enabled",
  "cinematic_hero",
  "day_sequence",
  "category_marquee",
  "cursor_glow",
] as const;

export function parseHeroMedia(raw: unknown): HeroMedia | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  try {
    const v = JSON.parse(raw) as Partial<HeroMedia>;
    // A media slot is only usable when the license/credit is recorded —
    // never show media we cannot attribute.
    if (!v?.url || !v?.license || !v?.credit) return null;
    const s = (x: unknown) => (typeof x === "string" && x.trim() !== "" ? x : undefined);
    return {
      url: v.url,
      poster: v.poster ?? "",
      credit: v.credit,
      license: v.license,
      avif: s(v.avif),
      webp: s(v.webp),
      portraitAvif: s(v.portraitAvif),
      portraitWebp: s(v.portraitWebp),
      portraitUrl: s(v.portraitUrl),
      blur: s(v.blur),
      sourceUrl: s(v.sourceUrl),
      sourceName: s(v.sourceName),
    };
  } catch {
    return null;
  }
}

export async function getExperienceConfig(): Promise<ExperienceConfig> {
  const [flagRows, settingRows] = await Promise.all([
    safeDb(() => prisma.featureFlag.findMany({ where: { key: { in: [...EXPERIENCE_FLAGS] } } })),
    safeDb(() =>
      prisma.platformSetting.findMany({ where: { key: { in: ["hero_mode", "hero_media", "motion_quality"] } } }),
    ),
  ]);

  const flagMap = new Map((flagRows ?? []).map((r) => [r.key, r.enabled]));
  const settingMap = new Map((settingRows ?? []).map((r) => [r.key, r.value]));

  const flag = (key: (typeof EXPERIENCE_FLAGS)[number], fallback: boolean) =>
    flagMap.has(key) ? Boolean(flagMap.get(key)) : fallback;

  const setting = (key: string) => settingMap.get(key);

  // Default is "photo" — the site ships with the bundled licensed pack
  // (src/lib/hero-bundle.ts, CC BY-SA 4.0, registered in
  // docs/MEDIA_CREDITS.md). Admins can switch to "scene" or "video".
  const heroModeRaw = setting("hero_mode");
  const heroMode: HeroMode =
    heroModeRaw === "scene" || heroModeRaw === "video" ? heroModeRaw : "photo";

  const motionQualityRaw = setting("motion_quality");
  const motionQuality: MotionQuality =
    motionQualityRaw === "high" || motionQualityRaw === "medium" || motionQualityRaw === "low"
      ? motionQualityRaw
      : "auto";

  // Admin override (the "bg pics link" setting) wins; without one the
  // bundled licensed pack is used. An override that is missing credit or
  // license is refused (falls back to the bundled pack) — media is never
  // shown unattributed.
  const heroMedia = parseHeroMedia(setting("hero_media")) ?? BUNDLED_HERO_MEDIA;

  // Video mode is only honoured when a real video URL is configured —
  // the bundled pack is photo-only, so video without an override falls
  // back to photo instead of promising a video that does not exist.
  const hasOverride = Boolean(setting("hero_media"));
  const effectiveHeroMode: HeroMode =
    heroMode === "video" && !hasOverride ? "photo" : heroMode;

  return {
    preloader: flag("preloader_enabled", true),
    cinematicHero: flag("cinematic_hero", true),
    daySequence: flag("day_sequence", true),
    categoryMarquee: flag("category_marquee", true),
    cursorGlow: flag("cursor_glow", true),
    motionQuality,
    heroMode: effectiveHeroMode,
    heroMedia,
  };
}

export const HERO_SLOGANS_KEY = "hero_slogans";
export const SECTION_TAGLINES_KEY = "section_taglines";

export async function getHeroSlogans(): Promise<SloganItem[]> {
  const rows = await safeDb(() =>
    prisma.platformSetting.findMany({ where: { key: { in: [HERO_SLOGANS_KEY, SECTION_TAGLINES_KEY] } } }),
  );
  const stored = new Map((rows ?? []).map((r) => [r.key, r.value]));
  const parsed = parseSlogans(stored.get(HERO_SLOGANS_KEY));
  return parsed ?? DEFAULT_SLOGANS;
}

export async function getSectionTaglines(): Promise<Record<SectionTaglineKey, SectionTagline>> {
  const rows = await safeDb(() =>
    prisma.platformSetting.findMany({ where: { key: { in: [HERO_SLOGANS_KEY, SECTION_TAGLINES_KEY] } } }),
  );
  const stored = new Map((rows ?? []).map((r) => [r.key, r.value]));
  const overrides = parseSectionTaglines(stored.get(SECTION_TAGLINES_KEY));
  return { ...DEFAULT_SECTION_TAGLINES, ...(overrides ?? {}) };
}

export { SECTION_TAGLINE_KEYS };
export type { SectionTaglineKey };
