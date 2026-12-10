import { en, type Dict } from "./en";
import { amFull as am } from "./am-full";
import type { Locale } from "./index";

type Nested = Record<string, unknown>;

function isPlainObject(v: unknown): v is Nested {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep-merge Amharic over English; missing AM keys keep the EN string. */
function deepMerge<T>(base: T, override: unknown): T {
  if (Array.isArray(base)) {
    return (Array.isArray(override) ? override : base) as T;
  }
  if (isPlainObject(base)) {
    const out: Nested = { ...(base as Nested) };
    if (isPlainObject(override)) {
      for (const [k, v] of Object.entries(override)) {
        out[k] = k in (base as Nested) ? deepMerge((base as Nested)[k], v) : v;
      }
    }
    return out as T;
  }
  return (override === undefined ? base : override) as T;
}

/** Server-side dictionary accessor for server components (SSR pages). */
export function getDictionary(locale: Locale): Dict {
  return locale === "am" ? deepMerge(en, am) : en;
}
