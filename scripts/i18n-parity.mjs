/**
 * i18n parity check — compares the key tree of am.ts against en.ts.
 * Missing keys fall back to English at runtime (by design), but this
 * script reports exactly which strings are still untranslated so the
 * Amharic experience can be completed deliberately.
 *
 * Run: node scripts/i18n-parity.mjs  (via tsx)
 */
import { en } from "../src/lib/i18n/en";
import { amFull as am } from "../src/lib/i18n/am-full";

function flatten(obj, prefix = "") {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") out.push(...flatten(v, key));
    else out.push(key);
  }
  return out;
}

const enKeys = new Set(flatten(en));
const amKeys = new Set(flatten(am));

const missingInAm = [...enKeys].filter((k) => !amKeys.has(k));
const extraInAm = [...amKeys].filter((k) => !enKeys.has(k));

console.log(`en keys: ${enKeys.size}  am keys: ${amKeys.size}`);
if (missingInAm.length) {
  console.log(`\n— missing in Amharic (${missingInAm.length}) —`);
  for (const k of missingInAm) console.log("  " + k);
}
if (extraInAm.length) {
  console.log(`\n— unknown in English (${extraInAm.length}) —`);
  for (const k of extraInAm) console.log("  " + k);
}
if (!missingInAm.length && !extraInAm.length) console.log("✓ dictionaries are in parity");
process.exit(0);
