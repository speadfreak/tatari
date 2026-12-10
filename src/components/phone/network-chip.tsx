"use client";

import * as React from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useT } from "@/lib/i18n";

type NetState = "online" | "slow" | "offline";

/**
 * Network status chip — honest connection feedback for the phone
 * experience. Shows only on change (slow/offline) and shortly after
 * recovery; on very slow connections it says data saving is on.
 */
export function NetworkChip() {
  const t = useT();
  const [state, setState] = React.useState<NetState>("online");
  const [visible, setVisible] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const conn = (navigator as { connection?: { effectiveType?: string; addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void } }).connection;
    let last: NetState = "online";

    const compute = (): NetState => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return "offline";
      const et = conn?.effectiveType ?? "4g";
      return et === "slow-2g" || et === "2g" ? "slow" : "online";
    };

    const update = () => {
      const next = compute();
      if (next === last && next === "online") {
        setVisible(false);
        return;
      }
      setState(next);
      setVisible(next !== "online");
      if (next === "online") {
        // brief confirmation after recovery
        setVisible(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setVisible(false), 2600);
      }
      last = next;
    };

    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    conn?.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      conn?.removeEventListener?.("change", update);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (state === "online" && !visible) return null;

  const label =
    state === "offline" ? t("phone.netOffline") : state === "slow" ? t("phone.netSlow") : t("phone.netOnline");

  return (
    <div
      role="status"
      className={`net-chip ${visible ? "opacity-100" : "opacity-0 pointer-events-none"}`}
    >
      {state === "offline" ? (
        <WifiOff className="size-3.5 text-red" aria-hidden="true" />
      ) : (
        <Wifi className={`size-3.5 ${state === "slow" ? "text-gold" : "text-green"}`} aria-hidden="true" />
      )}
      <span className={state === "offline" ? "text-red" : "text-ink"}>{label}</span>
    </div>
  );
}
