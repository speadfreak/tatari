/**
 * Stealth-gate single source of truth.
 *
 * /admin only renders when the visitor carries the `tatari_gate` cookie,
 * which /api/gate issues after the visitor typed the secret URL fragment
 * (e.g. tatari-gold.vercel.app/#jj2727/admin). The fragment never reaches
 * the server on a page navigation — an invisible client watcher posts it
 * and the server compares it privately.
 *
 * Expected fragment resolution:
 *   1. ADMIN_GATE_HASH env var (recommended — set it in hosting to a
 *      private value, since this repository is public);
 *   2. built-in default `jj2727/admin` (the owner's chosen fragment) so
 *      the gate works out of the box on fresh deployments instead of
 *      failing closed forever.
 *
 * The cookie value is a SHA-256 of (fragment + SESSION_SECRET) computed
 * server-side only — no secret exists in the client bundle. Uses Web
 * Crypto so the same helper also runs inside the Edge middleware.
 */

export const GATE_COOKIE = "tatari_gate";
export const DEFAULT_GATE_HASH = "jj2727/admin";

export function expectedGateHash(): string {
  const fromEnv = (process.env.ADMIN_GATE_HASH ?? "").trim();
  return fromEnv.length > 0 ? fromEnv : DEFAULT_GATE_HASH;
}

export async function gateToken(): Promise<string> {
  const secret = process.env.SESSION_SECRET ?? "";
  const data = new TextEncoder().encode(`${expectedGateHash()}:${secret}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
