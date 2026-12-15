import { describe, it, expect } from "vitest";
import { en } from "@/lib/i18n/en";
import { amFull } from "@/lib/i18n/am-full";

function flatten(obj: unknown, prefix = ""): string[] {
  const out: string[] = [];
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object") out.push(...flatten(v, key));
      else out.push(key);
    }
  }
  return out;
}

describe("i18n parity (EN ↔ አማርኛ)", () => {
  it("every quickJobs EN key has an Amharic translation", () => {
    const enKeys = flatten(en.quickJobs);
    const amKeys = new Set(flatten((amFull as Record<string, unknown>).quickJobs));
    const missing = enKeys.filter((k) => !amKeys.has(k));
    expect(missing, `missing AM translations: ${missing.slice(0, 20).join(", ")}`).toEqual([]);
  });

  it("reliability hints are translated", () => {
    const enKeys = flatten(en.reliability);
    const amKeys = new Set(flatten((amFull as Record<string, unknown>).reliability));
    const missing = enKeys.filter((k) => !amKeys.has(k));
    expect(missing).toEqual([]);
  });
});
