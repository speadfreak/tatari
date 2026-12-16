/**
 * Tatari Line — no-smartphone access engine.
 *
 * The menu/flow engine is defined as DATA and is a PURE function: the same
 * state machine drives Telegram, SMS, USSD and the agent console. Channel
 * adapters only transport text. Amharic-first (default language is "am").
 *
 * HONESTY RULES baked in:
 * - "Tatari is not an emergency service" is printed on every safety reply.
 * - Nothing claims a delivery that did not happen (statuses live in the log).
 * - Workers are never asked to pay anything.
 */

export type LineLang = "am" | "en";

export type LineEffect =
  | { type: "REGISTER"; name: string; tradeSlug: string; subCity: string }
  | { type: "SET_AVAILABLE"; hours: number }
  | { type: "LIST_JOBS"; myJobs?: boolean }
  | { type: "CLAIM"; jobId: string }
  | { type: "CHECK_IN" }
  | { type: "CHECK_OUT" }
  | { type: "UNSAFE_ALERT"; note?: string }
  | { type: "EMP_POST"; tradeSlug: string; subCity: string; startOption: string; payNote: string }
  | { type: "EMP_CLAIMS" }
  | { type: "EMP_CONFIRM"; pickIndex: number }
  | { type: "STOP" }
  | { type: "SET_LANG"; lang: LineLang }
  | { type: "LINK"; code: string };

export type LineData = Record<string, unknown>;

export type LineStepResult = {
  reply: string;
  state: string;
  data: LineData;
  effects: LineEffect[];
};

/** Short, honest emergency banner — never implies Tatari can rescue anyone. */
export function safetyBanner(lang: LineLang): string {
  return lang === "am"
    ? "ታታሪ የአደጋ ጊዜ አገልግሎት አይደለም። ከፍተኛ አደጋ ከሆነ ወዲያውኑ 907 ወይም የአካባቢዎን የድንገተን ቁጥር ይደውሉ።"
    : "Tatari is not an emergency service. For a serious emergency call 907 or your local emergency number right away.";
}

// ---------- Data-driven menu (admin-editable via LineMenuText overrides) ----------

const MAIN_MENU_AM = [
  "ታታሪ መምሪያ — ቁጥሩን ላክ:",
  "1 ስራ ፈልግ",
  "2 አሁን ዝግጁ ነኝ",
  "3 ስራዎቼ",
  "4 መገኘት መዝግብ",
  "5 እርዳታ",
  "AM/EN — ቋንቋ ቀይር",
].join("\n");

const MAIN_MENU_EN = [
  "Tatari menu — reply with a number:",
  "1 Find work",
  "2 I'm available now",
  "3 My jobs",
  "4 Check in",
  "5 Help",
  "AM/EN — change language",
].join("\n");

export const REG_TRADES: { slug: string; am: string; en: string }[] = [
  { slug: "masonry", am: "ጠረጴርነት", en: "Masonry" },
  { slug: "concrete", am: "ኮንክሪት ሥራ", en: "Concrete works" },
  { slug: "scaffolding", am: "ሰላላ", en: "Scaffolding" },
  { slug: "helpers", am: "የግንባታ ረዳቶች", en: "Construction helper" },
  { slug: "residential-wiring", am: "የቤት ውስጥ ገመድ ሥራ", en: "Residential wiring" },
  { slug: "plumbing-general", am: "ቱቦላይንግ", en: "Plumbing" },
  { slug: "painting", am: "ሳህን ቅብ", en: "Painting" },
  { slug: "welding", am: "ጥፍጥፍ", en: "Welding" },
];

export const SUB_CITIES_AM: Record<string, string> = {
  "Addis Ketema": "አዲስ ከተማ",
  "Akaky Kaliti": "አካቂ ቃሊቲ",
  Arada: "አራዳ",
  Bole: "ቦሌ",
  Gullele: "ጉሌሌ",
  Kirkos: "ኪርኮስ",
  "Kolfe Keranio": "ኮልፈ ቀራኒዮ",
  Lideta: "ልደታ",
  "Nifas Silk-Lafto": "ንፋስ ስልክ ላፍቶ",
  Yeka: "ያካ",
  "Lemi Kura": "ለሚ ኩራ",
};

export function helpText(lang: LineLang): string {
  return lang === "am"
    ? "እርዳታ፦ ቁጥር ይላኩ (1–5)። መመዝገብ፦ ስምዎን ይላኩ። መልእክት ለማቆም፦ STOP ይላኩ። የታታሪ መታወቂያ ለማጣመር፦ LINK <ኮድ> ይላኩ። ለሰራተኞች ነጻ ነው — ታታሪ ከሰራተኞች ምንም አይጠይቅም።"
    : "Help: reply with a number (1–5). To register: send your name. To stop messages: send STOP. To link your Tatari ID: send LINK <code>. Tatari is free for workers — Tatari never asks workers for money.";
}

export function mainMenu(lang: LineLang, verified: boolean, name?: string | null): string {
  if (!verified) {
    return lang === "am"
      ? `እንኳን ደህና መጡ${name ? ` ${name}` : ""}! ለመጀመር ስምዎን ይላኩ (ለምሳሌ፦ አበበ ተስፋዬ)። ወይም LINK <ኮድ> በመላክ የነባር መለያ ያጣምሩ። ቋንቋ ለመቀየር፦ EN`
      : `Welcome${name ? ` ${name}` : ""}! To start, send your name (e.g. Abebe Tesfaye). Or send LINK <code> to link an existing Tatari ID. To switch language: AM`;
  }
  return lang === "am" ? MAIN_MENU_AM : MAIN_MENU_EN;
}

function tradeList(lang: LineLang): string {
  return REG_TRADES.map((t, i) => `${i + 1} ${lang === "am" ? t.am : t.en}`).join("\n");
}

function subCityList(lang: LineLang): string {
  return Object.entries(SUB_CITIES_AM)
    .map(([en, am], i) => `${i + 1} ${lang === "am" ? am : en}`)
    .join("\n");
}

function isDigits(s: string): boolean {
  return /^\d+$/.test(s);
}

/**
 * PURE transition function. Same behaviour for every channel.
 * `verified` = identity is linked to a Tatari user.
 */
export function handleLineInput(
  state: string,
  data: LineData,
  rawInput: string,
  ctx: { lang: LineLang; verified: boolean; name?: string | null },
): LineStepResult {
  const lang = ctx.lang;
  const input = rawInput.trim();
  const upper = input.toUpperCase();

  // ---------- Global commands, valid in any state ----------
  if (upper === "STOP") {
    return {
      reply: lang === "am" ? "መልእክቶች ተቋርጠዋል። እንደገና ለመጀመር፦ START ይላኩ።" : "Messages stopped. To start again: START",
      state: "OPTED_OUT",
      data: {},
      effects: [{ type: "STOP" }],
    };
  }
  if (upper === "START") {
    return { reply: mainMenu(lang, ctx.verified, ctx.name), state: "MENU", data: {}, effects: [] };
  }
  if (upper === "AM" || upper === "EN") {
    return {
      reply: `${upper === "AM" ? "ቋንቋ፦ አማርኛ" : "Language: English"}\n${mainMenu(upper === "AM" ? "am" : "en", ctx.verified, ctx.name)}`,
      state: "MENU",
      data: { lang: upper === "AM" ? "am" : "en" },
      effects: [{ type: "SET_LANG", lang: upper === "AM" ? "am" : "en" }],
    };
  }
  const linkMatch = input.match(/^LINK\s+([A-Z0-9]{4,10})$/i);
  if (linkMatch) {
    return {
      reply: lang === "am" ? "ኮዱ እየረጋገጠ ነው…" : "Checking the code…",
      state,
      data,
      effects: [{ type: "LINK", code: linkMatch[1].toUpperCase() }],
    };
  }
  if (upper === "UNSAFE" || upper.startsWith("UNSAFE ")) {
    const note = upper.replace(/^UNSAFE\s*/i, "").slice(0, 200) || undefined;
    return {
      reply: safetyBanner(lang),
      state: "MENU",
      data,
      effects: [{ type: "UNSAFE_ALERT", note }],
    };
  }

  // ---------- Unverified: registration is the only flow ----------
  if (!ctx.verified) {
    if (state === "REG_NAME" || (state === "MENU" && input.length > 0 && !isDigits(input))) {
      const name = input.slice(0, 80);
      return {
        reply: `${lang === "am" ? `ጎበዝ, ${name}! ሙያዎን ይምረጩ፦\n${tradeList(lang)}` : `Great, ${name}! Choose your trade:\n${tradeList(lang)}`}`,
        state: "REG_TRADE",
        data: { regName: name, lang },
        effects: [],
      };
    }
    if (state === "REG_TRADE") {
      if (!isDigits(input) || Number(input) < 1 || Number(input) > REG_TRADES.length) {
        return {
          reply: lang === "am" ? `እባክዎ 1–${REG_TRADES.length} መካከል ይምረጩ፦\n${tradeList(lang)}` : `Please choose 1–${REG_TRADES.length}:\n${tradeList(lang)}`,
          state: "REG_TRADE",
          data,
          effects: [],
        };
      }
      const trade = REG_TRADES[Number(input) - 1];
      return {
        reply: lang === "am" ? `ክ/ከተማዎን ይምረጩ፦\n${subCityList(lang)}` : `Choose your sub-city:\n${subCityList(lang)}`,
        state: "REG_SUBCITY",
        data: { ...data, tradeSlug: trade.slug },
        effects: [],
      };
    }
    if (state === "REG_SUBCITY") {
      const keys = Object.keys(SUB_CITIES_AM);
      if (!isDigits(input) || Number(input) < 1 || Number(input) > keys.length) {
        return {
          reply: lang === "am" ? `እባክዎ 1–${keys.length} መካከል ይምረጩ፦\n${subCityList(lang)}` : `Please choose 1–${keys.length}:\n${subCityList(lang)}`,
          state: "REG_SUBCITY",
          data,
          effects: [],
        };
      }
      const subCity = keys[Number(input) - 1];
      return {
        reply:
          (lang === "am"
            ? `ተመዘገበ! ታታሪ ለሰራተኞች ነጻ ነው — ምንም አይጠይቅም። ክፍት ስራዎች ሲወጡ እናሳውቋለን።\n`
            : "Registered! Tatari is free for workers — we never ask workers for money. You'll get an alert when a nearby quick job opens.\n") + mainMenu(lang, true),
        state: "MENU",
        data: { lang },
        effects: [
          {
            type: "REGISTER",
            name: String(data.regName ?? ""),
            tradeSlug: String(data.tradeSlug ?? REG_TRADES[0].slug),
            subCity,
          },
        ],
      };
    }
    return { reply: mainMenu(lang, false, ctx.name), state: "MENU", data, effects: [] };
  }

  // ---------- Verified flows ----------
  switch (state) {
    case "MENU": {
      if (input === "1") {
        return {
          reply: lang === "am" ? "ክፍት አጭር ስራዎች እየተፈለጉ ነው…" : "Searching open quick jobs…",
          state: "MENU",
          data,
          effects: [{ type: "LIST_JOBS" }],
        };
      }
      if (input === "2") {
        return {
          reply: lang === "am" ? "ለስንት ሰዓታት ዝግጁ ነዎት? ቁጥር ይላኩ (ለምሳሌ፦ 6)። ለመሰረዝ፦ 0" : "For how many hours are you available? Reply with a number (e.g. 6). To clear: 0",
          state: "AVAIL_HOURS",
          data,
          effects: [],
        };
      }
      if (input === "3") {
        return {
          reply: lang === "am" ? "ስራዎችዎ እየተፈለጉ ነው…" : "Looking up your jobs…",
          state: "MENU",
          data,
          effects: [{ type: "LIST_JOBS", myJobs: true }],
        };
      }
      if (input === "4") {
        return {
          reply: lang === "am" ? "መገኘትዎ እየተመዘገበ ነው…" : "Recording your check-in…",
          state: "MENU",
          data,
          effects: [{ type: "CHECK_IN" }],
        };
      }
      if (input === "5") {
        return { reply: `${helpText(lang)}\n\n${mainMenu(lang, true)}`, state: "MENU", data, effects: [] };
      }
      return { reply: mainMenu(lang, true, ctx.name), state: "MENU", data, effects: [] };
    }
    case "AVAIL_HOURS": {
      if (!isDigits(input)) {
        return {
          reply: lang === "am" ? "እባክዎ ቁጥር ይላኩ (ለምሳሌ፦ 6)። ለመሰረዝ፦ 0" : "Reply with a number of hours (e.g. 6). To clear: 0",
          state: "AVAIL_HOURS",
          data,
          effects: [],
        };
      }
      const hours = Number(input);
      if (hours === 0) {
        return {
          reply: lang === "am" ? "ዝግጁነትዎ ተሰርዟል።" : "Availability cleared.",
          state: "MENU",
          data,
          effects: [{ type: "SET_AVAILABLE", hours: 0 }],
        };
      }
      if (hours < 1 || hours > 12) {
        return {
          reply: lang === "am" ? "1–12 ሰዓት መካከል ይምረጩ።" : "Choose between 1 and 12 hours.",
          state: "AVAIL_HOURS",
          data,
          effects: [],
        };
      }
      return {
        reply: lang === "am" ? `ዝግጁ ነዎት — ${hours} ሰዓት። በራስ-ሰር ይወገዳል።` : `You're marked available for ${hours}h. It auto-expires.`,
        state: "MENU",
        data,
        effects: [{ type: "SET_AVAILABLE", hours }],
      };
    }
    default:
      return { reply: mainMenu(lang, ctx.verified, ctx.name), state: "MENU", data, effects: [] };
  }
}
