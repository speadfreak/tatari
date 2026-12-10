"use client";

import * as React from "react";

/**
 * Admin stealth-gate watcher.
 *
 * Lives in the root layout on every page. When the visitor navigates with
 * a URL fragment (e.g. types `/#jj2727/admin`), the fragment is posted to
 * /api/gate — the server decides, in private, whether it matches
 * ADMIN_GATE_HASH. Correct fragment → gate cookie + redirect to /admin.
 * Wrong fragment → the endpoint 404s and nothing visible happens.
 *
 * No secret exists in the client bundle: the component posts whatever
 * fragment is present and lets the server answer.
 */
export function AdminGate() {
  React.useEffect(() => {
    let cancelled = false;

    const tryGate = async () => {
      const hash = window.location.hash;
      if (!hash || hash === "#") return; // nothing to check
      try {
        const res = await fetch("/api/gate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ hash }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { ok: boolean; redirect?: string };
        if (!cancelled && data.ok && data.redirect) {
          window.location.assign(data.redirect);
        }
      } catch {
        /* network hiccup — ignore */
      }
    };

    tryGate();
    window.addEventListener("hashchange", tryGate);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", tryGate);
    };
  }, []);

  return null;
}
