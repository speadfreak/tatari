import { prisma, safeDb } from "@/lib/db";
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
  url: string;
  poster: string;
  credit: string;
  license: string;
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

function parseHeroMedia(raw: unknown): HeroMedia | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  try {
    const v = JSON.parse(raw) as Partial<HeroMedia>;
    // A media slot is only usable when the license/credit is recorded —
    // never show media we cannot attribute.
    if (!v?.url || !v?.license || !v?.credit) return null;
    return { url: v.url, poster: v.poster ?? "", credit: v.credit, license: v.license };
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

  const heroModeRaw = setting("hero_mode");
  const heroMode: HeroMode =
    heroModeRaw === "photo" || heroModeRaw === "video" ? heroModeRaw : "scene";

  const motionQualityRaw = setting("motion_quality");
  const motionQuality: MotionQuality =
    motionQualityRaw === "high" || motionQualityRaw === "medium" || motionQualityRaw === "low"
      ? motionQualityRaw
      : "auto";

  const heroMedia = parseHeroMedia(setting("hero_media"));

  // Photo/video modes are only honoured when properly licensed media is
  // configured; otherwise the code-generated cinematic scene is used.
  const effectiveHeroMode: HeroMode = heroMedia ? heroMode : "scene";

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
