"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Visible refresh control for feeds (no pull-to-refresh — it fights the
 * browser and nested scrolls). Pairs with <ForegroundRefresh />, which
 * silently revalidates when the app comes back to the foreground, so the
 * user always sees current data without gestures.
 */
export function RefreshButton({
  className,
  label,
}: {
  className?: string;
  label?: string;
}) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const refresh = React.useCallback(() => {
    setBusy(true);
    router.refresh();
    // Clear after the router round-trip settles (or fails) — the icon is
    // feedback, not a promise of network completion.
    window.setTimeout(() => setBusy(false), 700);
  }, [router]);

  return (
    <button
      type="button"
      onClick={refresh}
      aria-label={label ?? t("common.refresh")}
      title={label ?? t("common.refresh")}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-4 text-sm text-muted transition-colors hover:border-gold hover:text-gold",
        className,
      )}
    >
      <RefreshCw className={cn("size-4", busy && "animate-spin")} aria-hidden="true" />
      {label ? <span>{label}</span> : null}
    </button>
  );
}

/**
 * Auto-refresh when the tab/app returns to the foreground (throttled so a
 * rapid app-switch doesn't spam the server). Render once per feed/page.
 */
export function ForegroundRefresh({ everyMs = 30_000 }: { everyMs?: number }) {
  const router = useRouter();
  const last = React.useRef(0);

  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - last.current < everyMs) return;
      last.current = now;
      router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router, everyMs]);

  return null;
}

/** Convenience wrapper: visible button + foreground auto-refresh. */
export function FeedRefresh({ label }: { label?: string }) {
  return (
    <>
      <RefreshButton label={label} />
      <ForegroundRefresh />
    </>
  );
}
