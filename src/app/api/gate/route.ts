import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { GATE_COOKIE, expectedGateHash, gateToken } from "@/lib/admin-gate";

/**
 * Issues the admin gate cookie after validating the secret URL fragment.
 * The fragment (e.g. #jj2727/admin) never reaches the server in a page
 * request — the AdminGate client component posts it here; it is compared
 * against ADMIN_GATE_HASH, which lives only on the server.
 *
 * Fails closed: wrong/missing hash → generic 404, rate-limited per IP.
 */
const GATE_TTL_SEC = 60 * 60 * 12; // re-enter the hash after 12h

export async function POST(req: Request) {
  const ip = clientIp(new Headers(req.headers));
  const rl = rateLimit(`gate:${ip}`, 6, 10 * 60_000);
  if (!rl.ok) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  const expected = expectedGateHash();
  if (!expected) {
    // Gate not configured — never unlock.
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  let body: { hash?: string } = {};
  try {
    body = (await req.json()) as { hash?: string };
  } catch {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const provided = (body.hash ?? "").replace(/^#/, "").trim();
  if (provided !== expected) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const jar = await cookies();
  jar.set(GATE_COOKIE, await gateToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GATE_TTL_SEC,
  });

  await audit({ action: "LOGIN", entity: "admin_gate", ip });

  return NextResponse.json({ ok: true, redirect: "/admin" });
}
