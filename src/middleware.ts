import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateToken } from "@/lib/admin-gate";

/**
 * Stealth gate for the admin panel.
 *
 * The admin UI is not discoverable: /admin only responds when the visitor
 * carries the gate cookie, which is issued exclusively by /api/gate after
 * the visitor navigated with the secret hash (e.g. /#jj2727/admin — the
 * fragment never reaches the server; the client posts it, the server
 * compares it against a server-only value).
 *
 * Without the gate cookie, /admin rewrites to a real 404 — scanners,
 * crawlers and curious users see "not found", nothing else.
 */
export async function middleware(req: NextRequest) {
  const provided = req.cookies.get(GATE_COOKIE)?.value;
  if (provided && provided.length > 0 && provided === (await gateToken())) {
    return NextResponse.next();
  }
  // Real 404, admin never hinted at.
  const url = req.nextUrl.clone();
  url.pathname = "/gate-404";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
