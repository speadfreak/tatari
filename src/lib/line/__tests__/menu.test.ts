import { describe, it, expect } from "vitest";
import { handleLineInput, mainMenu, safetyBanner, type LineStepResult } from "../menu";

function step(
  state: string,
  data: Record<string, unknown>,
  input: string,
  opts: { verified?: boolean; lang?: "am" | "en" } = {},
): LineStepResult {
  return handleLineInput(state, data, input, {
    lang: opts.lang ?? "en",
    verified: opts.verified ?? false,
  });
}

describe("Tatari Line — pure state machine", () => {
  it("unverified user gets a registration prompt, not the menu", () => {
    const r = step("MENU", {}, "hello");
    expect(r.state).toBe("REG_TRADE");
    expect(r.reply).toContain("Masonry");
    expect(r.data.regName).toBe("hello");
  });

  it("registration completes through trade and sub-city and emits REGISTER", () => {
    const a = step("REG_TRADE", { regName: "Abebe" }, "1");
    expect(a.state).toBe("REG_SUBCITY");
    expect(a.data.tradeSlug).toBe("masonry");
    const b = step("REG_SUBCITY", a.data, "4"); // Bole
    expect(b.state).toBe("MENU");
    expect(b.effects).toHaveLength(1);
    expect(b.effects[0]).toMatchObject({ type: "REGISTER", name: "Abebe", tradeSlug: "masonry", subCity: "Bole" });
    expect(b.reply).toContain("free for workers");
  });

  it("rejects out-of-range numeric answers without losing state", () => {
    const r = step("REG_TRADE", { regName: "Abebe" }, "99");
    expect(r.state).toBe("REG_TRADE");
    expect(r.effects).toHaveLength(0);
  });

  it("STOP works from any state and opts out", () => {
    const r = step("REG_TRADE", {}, "STOP");
    expect(r.state).toBe("OPTED_OUT");
    expect(r.effects[0]).toMatchObject({ type: "STOP" });
  });

  it("AM/EN switches language and persists it in session data", () => {
    const r = step("MENU", {}, "EN", { verified: true });
    expect(r.effects[0]).toMatchObject({ type: "SET_LANG", lang: "en" });
    expect(r.data.lang).toBe("en");
  });

  it("verified menu drives availability with auto-expiry effect", () => {
    const ask = step("MENU", {}, "2", { verified: true });
    expect(ask.state).toBe("AVAIL_HOURS");
    const done = step("AVAIL_HOURS", {}, "6", { verified: true });
    expect(done.effects[0]).toMatchObject({ type: "SET_AVAILABLE", hours: 6 });
    expect(done.reply).toContain("6h");
  });

  it("availability rejects out-of-range hours honestly", () => {
    const r = step("AVAIL_HOURS", {}, "20", { verified: true });
    expect(r.state).toBe("AVAIL_HOURS");
    expect(r.reply).toContain("1 and 12");
  });

  it("menu digits map to effects (find work, my jobs, check in)", () => {
    expect(step("MENU", {}, "1", { verified: true }).effects[0]).toMatchObject({ type: "LIST_JOBS" });
    expect(step("MENU", {}, "3", { verified: true }).effects[0]).toMatchObject({ type: "LIST_JOBS", myJobs: true });
    expect(step("MENU", {}, "4", { verified: true }).effects[0]).toMatchObject({ type: "CHECK_IN" });
  });

  it("UNSAFE always carries the not-an-emergency-service banner", () => {
    const r = step("MENU", {}, "UNSAFE ladder is shaking", { verified: true });
    expect(r.effects[0]).toMatchObject({ type: "UNSAFE_ALERT", note: "UNSAFE LADDER IS SHAKING".replace("UNSAFE ", "") || undefined });
    expect(r.reply).toContain("not an emergency service");
    expect(safetyBanner("am")).toContain("ታታሪ የአደጋ ጊዜ አገልግሎት አይደለም");
  });

  it("LINK code routes the effect and stays in the same state", () => {
    const r = step("MENU", {}, "LINK AB12CD", { verified: false });
    expect(r.effects[0]).toMatchObject({ type: "LINK", code: "AB12CD" });
    expect(r.state).toBe("MENU");
  });

  it("menu is Amharic-first for the default language", () => {
    const am = mainMenu("am", true);
    expect(am).toContain("ስራ ፈልግ");
    const en = mainMenu("en", true);
    expect(en).toContain("Find work");
  });
});
