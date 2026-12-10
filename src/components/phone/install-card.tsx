"use client";

/**
 * "Add to Home Screen" onboarding card — friendly bottom sheet after
 * meaningful engagement (30s on site + 2nd navigation, never instantly),
 * with the new brand icon, bilingual copy. Honors dismissal and real
 * installs; shows a manual iOS instruction when beforeinstallprompt
 * is unavailable (iOS Safari has no programmatic install).
 */
import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Plus, Square, Share2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { BottomSheet } from "@/components/phone/bottom-sheet";
import { LogoMark } from "@/components/brand/logo";
import { haptic } from "@/lib/haptics";

const KEY = "tatari_a2hs";
const NAV_KEY = "tatari_nav_count";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> };

function isStandalone(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      // iOS Safari
      (navigator as { standalone?: boolean }).standalone === true)
  );
}

export function InstallCard() {
  const t = useT();
  const [bip, setBip] = React.useState<BIPEvent | null>(null);
  const [show, setShow] = React.useState(false);
  const [installed, setInstalled] = React.useState(false);

  React.useEffect(() => {
    if (isStandalone()) return;
    try {
      if (localStorage.getItem(KEY) === "dismissed") return;
      const navCount = Number(localStorage.getItem(NAV_KEY) ?? "0") + 1;
      localStorage.setItem(NAV_KEY, String(navCount));

      const onBip = (e: Event) => {
        e.preventDefault();
        setBip(e as BIPEvent);
      };
      window.addEventListener("beforeinstallprompt", onBip);
      window.addEventListener("appinstalled", () => setInstalled(true));

      const eligible = navCount >= 2;
      const timer = setTimeout(() => {
        if (eligible) setShow(true);
      }, 30_000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", onBip);
      };
    } catch {
      /* private mode */
    }
  }, []);

  const dismiss = () => {
    haptic("tap");
    setShow(false);
    try {
      localStorage.setItem(KEY, "dismissed");
    } catch {
      /* ignore */
    }
  };

  const install = async () => {
    haptic("success");
    if (bip) {
      await bip.prompt();
      setShow(false);
      return;
    }
    setShow(false);
  };

  const isIOS =
    typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !bip;

  return (
    <BottomSheet open={show && !installed} onClose={dismiss} title={t("phone.installTitle")}>
      <div className="flex items-start gap-4 pb-2">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-line bg-surface-2">
          <LogoMark size={40} />
        </span>
        <div className="min-w-0">
          <p className="text-sm leading-relaxed text-muted">{t("phone.installBody")}</p>
          {isIOS ? (
            <ol className="mt-3 space-y-1.5 text-xs text-muted">
              <li className="flex items-center gap-2">
                <Share2 className="size-3.5 text-gold" /> Safari · Share
              </li>
              <li className="flex items-center gap-2">
                <Square className="size-3.5 text-gold" /> “Add to Home Screen”
              </li>
              <li className="flex items-center gap-2">
                <Plus className="size-3.5 text-gold" /> Tatari ታታሪ
              </li>
            </ol>
          ) : null}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {bip ? (
          <button
            onClick={install}
            className="pressable flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gold font-semibold text-[#171105]"
          >
            <Download className="size-4" /> {t("phone.install")}
          </button>
        ) : (
          <span className="flex min-h-[48px] items-center justify-center rounded-2xl bg-gold-soft text-xs font-semibold text-gold">
            {isIOS ? "Safari → Share → Add" : t("phone.install")}
          </span>
        )}
        <button
          onClick={dismiss}
          className="pressable flex min-h-[48px] items-center justify-center rounded-2xl border border-line font-semibold text-ink"
        >
          {t("phone.later")}
        </button>
      </div>
    </BottomSheet>
  );
}

/**
 * Nav counter — lightweight engagement tracker used by the install card
 * (page navigations during this session).
 */
export function NavCountTracker() {
  React.useEffect(() => {
    try {
      const session = sessionStorage.getItem("tatari_nav_session") ?? "0";
      sessionStorage.setItem("tatari_nav_session", String(Number(session) + 1));
    } catch {
      /* ignore */
    }
  }, []);
  return null;
}

/** Slide-in confirm pill for "copied" feedback (used after share fallback). */
export function CopyToast({ show }: { show: boolean }) {
  const t = useT();
  return (
    <AnimatePresence>
      {show && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="fixed bottom-28 left-1/2 z-[80] -translate-x-1/2 rounded-full border border-green/40 bg-green-soft px-4 py-2 text-xs font-semibold text-green"
          role="status"
        >
          {t("phone.copied")}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
