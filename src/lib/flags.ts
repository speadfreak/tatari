/**
 * Feature flags. Defaults are honest: things that require an external
 * provider are OFF until the provider is connected and verified.
 * Runtime overrides can live in the FeatureFlag table (Super Admin).
 */

function envFlag(key: string, fallback: boolean): boolean {
  const v = process.env[key];
  if (v === undefined || v === "") return fallback;
  return v === "true" || v === "1";
}

export const flags = {
  /** Rule-based AI assistant (honest, grounded in help content). Kill switch ready. */
  aiChat: envFlag("FEATURE_AI_CHAT", true),
  /** Payments: no provider is connected — always show the honest state until adapters ship. */
  payments: envFlag("FEATURE_PAYMENTS", false),
  /** Installable PWA (manifest + service worker registered in production). */
  pwa: envFlag("FEATURE_PWA", true),
  /** Sample/demo content seeding — must stay false in production. */
  seedDemoData: envFlag("SEED_DEMO_DATA", false),
  /** AI provider connected? (When true, server-side LLM calls are allowed.) */
  aiProvider: (process.env.AI_PROVIDER ?? "none") !== "none",
} as const;
