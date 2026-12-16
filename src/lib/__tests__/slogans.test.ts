import { describe, it, expect } from "vitest";
import {
  DEFAULT_SLOGANS,
  DEFAULT_SECTION_TAGLINES,
  SECTION_TAGLINE_KEYS,
  parseSlogans,
  parseSectionTaglines,
  validateSlogansInput,
  composeEnSlogan,
  composeAmSlogan,
  rotationEnabled,
  SLOGAN_INTERVAL_MS,
} from "@/lib/slogans";
import { en } from "@/lib/i18n/en";
import { amFull } from "@/lib/i18n/am-full";

describe("hero slogans — defaults and parity", () => {
  it("ships exactly the six brief words in order, every word bilingual", () => {
    expect(DEFAULT_SLOGANS.map((s) => s.en)).toEqual([
      "strength", "money", "treasure", "future", "pride", "freedom",
    ]);
    for (const s of DEFAULT_SLOGANS) {
      expect(s.en.trim().length).toBeGreaterThan(0);
      expect(s.am.trim().length).toBeGreaterThan(0);
    }
  });

  it("composes the exact dict fallback sentences", () => {
    // The static fallback (SEO / no-JS / reduced motion) must be
    // "Your skill is your strength." and the AM mirror must match
    // the original hero.titleAm line exactly.
    expect(composeEnSlogan("strength")).toBe("Your skill is your strength.");
    expect(composeAmSlogan("ጥንካሬዎ")).toBe("ችሎታዎ ጥንካሬዎ ነው።");
    expect(composeEnSlogan(en.hero.sloganLeadEn ? "strength" : "")).toBe("Your skill is your strength.");
  });

  it("slogan AM pairs agree between the defaults and the dictionaries", () => {
    const dictAm = (amFull as Record<string, any>).hero;
    // The dict fallback line must be the composition of the FIRST slogan.
    expect(dictAm.titleAm).toBe(composeAmSlogan(DEFAULT_SLOGANS[0].am));
    expect(en.hero.titleAm).toBe(composeAmSlogan(DEFAULT_SLOGANS[0].am));
  });

  it("rotation cadence is ~2.2s per the brief", () => {
    expect(SLOGAN_INTERVAL_MS).toBe(2200);
  });
});

describe("rotation gate (reduced motion / pause / visibility)", () => {
  const on = rotationEnabled(false, false, true, 6, false);
  it("rotates in the normal case", () => expect(on).toBe(true));

  it("never rotates under prefers-reduced-motion", () => {
    expect(rotationEnabled(true, false, true, 6, false)).toBe(false);
  });

  it("pauses on hover and on focus", () => {
    expect(rotationEnabled(false, true, true, 6, false)).toBe(false);
  });

  it("does not run while the preloader owns the screen", () => {
    expect(rotationEnabled(false, false, false, 6, false)).toBe(false);
  });

  it("does not run in a hidden tab", () => {
    expect(rotationEnabled(false, false, true, 6, true)).toBe(false);
  });

  it("does not run for a single word", () => {
    expect(rotationEnabled(false, false, true, 1, false)).toBe(false);
  });
});

describe("slogan parsing and admin validation", () => {
  it("parses stored JSON and drops one-sided (non-parity) items", () => {
    const parsed = parseSlogans([
      { en: "strength", am: "ጥንካሬዎ", enabled: true },
      { en: "orphan", am: "", enabled: true }, // no AM pair — dropped
      { en: "", am: "ገንዘብዎ", enabled: true }, // no EN — dropped
      { en: "treasure", am: "ሀብትዎ", enabled: false }, // disabled, kept
    ]);
    expect(parsed).toHaveLength(2);
    expect(parsed?.[0]).toEqual({ en: "strength", am: "ጥንካሬዎ", enabled: true });
    expect(parsed?.[1].enabled).toBe(false);
  });

  it("falls back to defaults when nothing valid is stored", () => {
    expect(parseSlogans(null)).toBeNull();
    expect(parseSlogans("not json")).toBeNull();
    expect(parseSlogans([{ en: "x", am: "" }])).toBeNull();
    expect(parseSlogans([])).toBeNull();
  });

  it("admin validation refuses empty lists, one-sided pairs and duplicates", () => {
    expect(validateSlogansInput([])).toMatch(/cannot be empty/i);
    expect(validateSlogansInput([{ en: "money", am: "", enabled: true }])).toMatch(/BOTH/i);
    expect(
      validateSlogansInput([
        { en: "money", am: "ገንዘብዎ", enabled: true },
        { en: "Money", am: "ገንዘብዎ", enabled: true },
      ]),
    ).toMatch(/twice/i);
    expect(
      validateSlogansInput([{ en: "pride", am: "ኩራትዎ", enabled: true }]),
    ).toBeNull();
  });
});

describe("section taglines — parity and honesty rules", () => {
  const dictTaglines = (en as unknown as Record<string, any>).taglines;
  const amTaglines = (amFull as unknown as Record<string, any>).taglines;

  it("defines all seven audiences in the dictionary", () => {
    for (const key of SECTION_TAGLINE_KEYS) {
      expect(dictTaglines[key], `en.taglines.${key} missing`).toBeTruthy();
      expect(dictTaglines[key].en.trim()).toBeTruthy();
      expect(dictTaglines[key].am.trim()).toMatch(/[\u1200-\u137F]/); // Ethiopic
    }
  });

  it("has an Amharic mirror for every audience line", () => {
    for (const key of SECTION_TAGLINE_KEYS) {
      expect(amTaglines?.[key]?.am?.trim(), `am.taglines.${key} missing`).toBeTruthy();
    }
  });

  it("defaults and dictionaries agree word-for-word", () => {
    for (const key of SECTION_TAGLINE_KEYS) {
      expect(DEFAULT_SECTION_TAGLINES[key].en).toBe(dictTaglines[key].en);
      expect(DEFAULT_SECTION_TAGLINES[key].am).toBe(amTaglines[key].am);
    }
  });

  it("never promises guaranteed income, hiring or speed", () => {
    const banned = /guarantee|instant(ly)? hire|guaranteed income|instant money|get rich/i;
    for (const key of SECTION_TAGLINE_KEYS) {
      expect(banned.test(DEFAULT_SECTION_TAGLINES[key].en)).toBe(false);
      expect(banned.test(DEFAULT_SECTION_TAGLINES[key].am)).toBe(false);
    }
    for (const s of DEFAULT_SLOGANS) {
      expect(banned.test(s.en)).toBe(false);
    }
  });

  it("tagline DB overrides require both languages", () => {
    const parsed = parseSectionTaglines({
      quickJobs: { en: "Work that can't wait.", am: "ስራ ሳይዘገይ።" },
      workers: { en: "only english" }, // one-sided — rejected
    });
    expect(parsed?.quickJobs).toBeTruthy();
    expect(parsed?.workers).toBeUndefined();
    expect(parseSectionTaglines("bad json")).toBeNull();
  });
});
