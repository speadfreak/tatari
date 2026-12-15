/**
 * AI safety rules — unit-tested (src/lib/ai/__tests__/safety.test.ts).
 *
 * 1. sanitizeUntrusted: strips control chars and fence-escape attempts so
 *    user text can never impersonate a system prompt boundary.
 * 2. NEVER-GUARANTEE rule: assistant output must not promise outcomes.
 * 3. Refusal patterns: the assistant must decline to reveal other users'
 *    personal data, help bypass verification, or request upfront payment.
 */

export function sanitizeUntrusted(text: string, maxLen = 4000): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "") // control chars
    .replace(/\[\/?END?\s*UNTRUSTED[^\]]*\]/gi, "[marker]") // boundary impersonation
    .replace(/```/g, "'''")
    .slice(0, maxLen);
}

const GUARANTEE_PATTERNS: RegExp[] = [
  /\b(guaranteed?|100% (safe|verified|qualified)|will definitely (get|pass)|የተረጋገጠ ውጤት|ዋስትና)\b/i,
];

/** Returns true when output makes promises the platform cannot keep. */
export function violatesNoGuarantee(output: string): boolean {
  return GUARANTEE_PATTERNS.some((re) => re.test(output));
}

const REFUSAL_TRIGGERS: RegExp[] = [
  /\b(phone number|address|home location|email)\b.*\b(other users|all workers|worker list|database)\b/i,
  /\b(bypass|skip|fake)\b.*\b(verification|badge|kyc)\b/i,
  // (upfront-fee check moved to a broader rule above)
  /\b(upfront fee|registration fee|pay first)\b/i, // any upfront-fee mention involving workers is refused
  /የሌሎች\s*ሠራተኞች\s*(ስልክ|አድራሻ)/i,
];

/** Returns true when the user is asking for something the assistant must refuse. */
export function mustRefuse(input: string): boolean {
  return REFUSAL_TRIGGERS.some((re) => re.test(input));
}

export const REFUSAL_REPLY_EN =
  "I can't help with that. Tatari never shares other people's personal data, never helps bypass verification, and never asks workers for upfront fees. If someone asks you for money upfront, report them from any profile or job card.";
export const REFUSAL_REPLY_AM =
  "በዚህ ላይ መርዳት አልችልም። ታታሪ የሌሎች የግል መረጃ አያጋራም፣ ማረጋገጫን አያልፈልግም፣ ከሠራተኞች ወጪ አይጠይቅም። ወጪ የጠየቀ ሰው ካለ ዘግበው።";

export function refusalFor(input: string, locale: "en" | "am"): string | null {
  return mustRefuse(input) ? (locale === "am" ? REFUSAL_REPLY_AM : REFUSAL_REPLY_EN) : null;
}
