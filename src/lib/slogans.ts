/**
 * Hero slogans + section taglines — single source of truth for defaults,
 * parsing, validation and composition. Pure module (no DB, no React) so it
 * is importable from client components, server components and tests.
 *
 * Persistence: both lists live in PlatformSetting as JSON and are editable
 * in Super Admin → Settings. Every change is recorded in the audit log
 * (CONFIG / PlatformSetting) so the admin UI can show change history.
 *
 * Bilingual parity rule: every slogan item must carry BOTH an English word
 * and its Amharic pair — enforced on parse (invalid items are dropped) and
 * in the admin editor (the form refuses to save a one-sided pair).
 *
 * Honesty rule: slogans never promise guaranteed income, hiring or speed —
 * they name what a skill can mean for a person. Words are nouns of value.
 */

export type SloganItem = { en: string; am: string; enabled: boolean };

export type SectionTagline = { en: string; am: string };

export const SECTION_TAGLINE_KEYS = [
  "quickJobs",
  "workers",
  "employers",
  "customers",
  "verified",
  "agents",
  "investors",
  "workManager",
] as const;
export type SectionTaglineKey = (typeof SECTION_TAGLINE_KEYS)[number];

/** Defaults — Amharic fragments carry their full surface form so the
 *  rotating line composes identically in both languages. Native review
 *  pending: see docs/I18N_REVIEW.md. */
export const DEFAULT_SLOGANS: SloganItem[] = [
  { en: "strength", am: "ጥንካሬዎ", enabled: true },
  { en: "money", am: "ገንዘብዎ", enabled: true },
  { en: "treasure", am: "ሀብትዎ", enabled: true },
  { en: "future", am: "ወደፊትዎ", enabled: true },
  { en: "pride", am: "ኩራትዎ", enabled: true },
  { en: "freedom", am: "ነፃነትዎ", enabled: true },
];

export const DEFAULT_SECTION_TAGLINES: Record<SectionTaglineKey, SectionTagline> = {
  quickJobs: { en: "Work that can't wait.", am: "ስራ ሳይዘገይ።" },
  workers: { en: "Free forever. Built for your hands.", am: "ለሰራተኞች ሁልጊዜ ነፃ።" },
  employers: { en: "The right hands, right when you need them.", am: "ትክክለኛ ባለሙያ፣ በሚፈልጉት ጊዜ።" },
  customers: { en: "Skilled pros, one tap away.", am: "ባለሙያ በአንድ ንክኪ።" },
  verified: { en: "Proof of skill.", am: "የክህሎት ማረጋገጫ።" },
  agents: { en: "Bring everyone in.", am: "ሁሉንም እናስገባ።" },
  investors: { en: "Infrastructure for skilled work in Ethiopia.", am: "ለክህሎት ሥራ መሠረተ ልማት።" },
  /* Work Manager — draft Amharic, needs native review (docs/I18N_REVIEW.md). */
  workManager: { en: "Run every site, every day.", am: "ሁሉንም ሥራ በአንድ ቦታ።" },
};

/** Rotation cadence — brief specifies ~2.2s per word. */
export const SLOGAN_INTERVAL_MS = 2200;

/**
 * The single rotation gate used by the hero headline. Rotation runs only
 * when motion is allowed, the user is not hovering/focusing the headline,
 * the intro/preloader has finished, there is something to rotate to, and
 * the tab is visible. Reduced motion therefore renders the first word
 * statically — identical to the SSR fallback HTML.
 */
export function rotationEnabled(
  reduced: boolean,
  paused: boolean,
  intro: boolean,
  count: number,
  hidden: boolean,
): boolean {
  return !reduced && !paused && intro && count > 1 && !hidden;
}

/** Headline composition — mirrors the static dict strings exactly:
 *  EN "Your skill is your strength." · AM "ችሎታዎ ጥንካሬዎ ነው።" */
export function composeEnSlogan(word: string): string {
  return `Your skill is your ${word}.`;
}
export function composeAmSlogan(word: string): string {
  return `ችሎታዎ ${word} ነው።`;
}

function cleanWord(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/**
 * Parse stored JSON into a valid list. Enforces bilingual parity: an item
 * without BOTH an English and an Amharic word is dropped, never rendered.
 * Returns null when nothing valid was stored (caller falls back to defaults).
 */
export function parseSlogans(raw: unknown): SloganItem[] | null {
  let items: unknown = raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    try {
      items = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  if (!Array.isArray(items) || items.length === 0) return null;
  const parsed: SloganItem[] = [];
  for (const it of items.slice(0, 12)) {
    if (!it || typeof it !== "object") continue;
    const rec = it as Record<string, unknown>;
    const en = cleanWord(rec.en);
    const am = cleanWord(rec.am);
    if (!en || !am) continue; // parity rule — a one-sided pair is invalid
    parsed.push({ en, am, enabled: rec.enabled !== false });
  }
  return parsed.length > 0 ? parsed : null;
}

/** Parse stored section taglines JSON over the defaults. */
export function parseSectionTaglines(
  raw: unknown,
): Partial<Record<SectionTaglineKey, SectionTagline>> | null {
  let rec: unknown = raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    try {
      rec = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  if (!rec || typeof rec !== "object" || Array.isArray(rec)) return null;
  const out: Partial<Record<SectionTaglineKey, SectionTagline>> = {};
  for (const key of SECTION_TAGLINE_KEYS) {
    const v = (rec as Record<string, unknown>)[key];
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const en = cleanWord((v as Record<string, unknown>).en);
    const am = cleanWord((v as Record<string, unknown>).am);
    if (en && am) out[key] = { en, am }; // parity rule — both languages required
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** Validate an admin-submitted list before saving. Returns an honest error
 *  string, or null when the list is valid. */
export function validateSlogansInput(
  pairs: { en: string; am: string; enabled: boolean }[],
): string | null {
  if (pairs.length === 0) return "The list cannot be empty — keep at least one slogan.";
  if (pairs.length > 12) return "Keep the list at 12 words or fewer.";
  const seen = new Set<string>();
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    if (!p.en.trim() || !p.am.trim()) {
      return `Row ${i + 1}: every slogan needs BOTH the English word and its Amharic pair.`;
    }
    const k = p.en.trim().toLowerCase();
    if (seen.has(k)) return `Row ${i + 1}: "${p.en.trim()}" appears twice.`;
    seen.add(k);
    if (p.en.trim().length > 24 || p.am.trim().length > 24) {
      return `Row ${i + 1}: keep words short — 24 characters max.`;
    }
  }
  return null;
}
