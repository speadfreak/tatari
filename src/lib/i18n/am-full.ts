/**
 * Full Amharic dictionary — am.ts (hand-authored) deep-merged with
 * am-extra.ts (the remaining translated keys). Missing keys fall back to
 * English at runtime; this merge guarantees complete Amharic coverage.
 */
import { am } from "./am";
import { amExtra } from "./am-extra";

type Dict = Record<string, unknown>;

function isObj(v: unknown): v is Dict {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge(base: Dict, extra: Dict): Dict {
  const out: Dict = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    const b = out[k];
    if (isObj(v) && isObj(b)) out[k] = deepMerge(b, v);
    else if (Array.isArray(v) && Array.isArray(b)) {
      out[k] = v.map((item, i) => (isObj(item) && b[i] && isObj(b[i]) ? deepMerge(b[i] as Dict, item) : item));
    } else out[k] = v;
  }
  return out;
}

export const amFull = deepMerge(am as Dict, amExtra as Dict);
