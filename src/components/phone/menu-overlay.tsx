"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Moon, MoonStar, Sun, X, Zap, Hand, Vibrate, Share2 } from "lucide-react";
import { useT, useLocale } from "@/lib/i18n";
import { useTheme } from "@/components/site/providers";
import { LogoStacked } from "@/components/brand/logo";
import { usePhonePrefs } from "@/lib/phone-prefs";
import { haptic } from "@/lib/haptics";
import { shareLink } from "@/lib/share";
import { cn } from "@/lib/utils";
import { ADMIN_ROLES } from "@/lib/rbac";
import type { Role } from "@prisma/client";

export type PhoneMenuUser = { name: string; role: Role } | null;

/**
 * Cinematic full-screen menu overlay for phones — smoky fog, large
 * staggered links with Ethiopic typography, language and theme in the
 * thumb zone, experience settings, contact at the bottom. Closes with
 * swipe-down, tap-outside or Escape.
 */
export function MenuOverlay({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: PhoneMenuUser;
}) {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const { theme, cycleTheme } = useTheme();
  const [prefs, updatePrefs] = usePhonePrefs();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [copied, setCopied] = React.useState(false);

  const dashboardHref =
    user?.role === "WORKER" || user?.role === "AGENT"
      ? "/app/worker"
      : user?.role === "EMPLOYER_OWNER"
        ? "/app/business"
        : user?.role === "CUSTOMER"
          ? "/app/customer"
          : ADMIN_ROLES.includes(user?.role as Role)
            ? "/admin"
            : "/login";

  const links = [
    { href: "/", label: t("phone.navHome") },
    { href: "/browse", label: t("phone.navBrowse") },
    { href: "/services", label: t("phone.navServices") },
    { href: "/workers", label: t("nav.workers") },
    { href: "/business", label: t("nav.business") },
    { href: "/about", label: t("nav.about") },
    { href: "/pricing", label: t("nav.pricing") },
    { href: "/trust", label: t("nav.trust") },
    { href: "/help", label: t("nav.help") },
  ];

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const toggle = (patch: Parameters<typeof updatePrefs>[0]) => {
    haptic("tap");
    updatePrefs(patch);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] overflow-hidden bg-bg/95 backdrop-blur-xl"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 48 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={t("phone.navMenu")}
          drag={reduce ? false : "y"}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.5 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 120 || info.velocity.y > 600) onClose();
          }}
        >
          <div className="menu-fog" aria-hidden="true" />
          <button
            onClick={onClose}
            aria-label={t("common.cancel")}
            className="pressable absolute end-4 top-4 z-10 grid size-11 place-items-center rounded-full border border-line bg-surface/60 text-ink"
          >
            <X className="size-5" />
          </button>

          <div
            className="relative flex h-full flex-col overflow-y-auto px-6 pb-8 pt-14"
            data-lenis-prevent
          >
            <div className="mb-6 flex flex-col items-center text-center">
              <LogoStacked size={44} animated />
              <p className="mt-2 font-ethiopic text-sm text-gold" lang="am" translate="no">
                {t("phone.menuTagline")}
              </p>
            </div>

            <nav aria-label={t("phone.navMenu")} className="flex flex-col">
              {links.map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={reduce ? false : { opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i + 0.08, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    href={l.href}
                    onClick={() => {
                      haptic("tap");
                      onClose();
                    }}
                    className={cn(
                      "flex min-h-[56px] items-center border-b border-line/60 font-display text-2xl font-semibold tracking-tight transition-colors",
                      pathname === l.href ? "text-gold" : "text-ink hover:text-gold",
                    )}
                  >
                    {l.label}
                    {pathname === l.href && (
                      <span className="ms-3 inline-block h-1.5 w-6 rounded-full bg-gold" aria-hidden="true" />
                    )}
                  </Link>
                </motion.div>
              ))}
            </nav>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <Link
                href={user ? dashboardHref : "/register"}
                onClick={() => {
                  haptic("tap");
                  onClose();
                }}
                className="pressable flex min-h-[52px] items-center justify-center rounded-2xl bg-gold px-4 font-semibold text-[#171105]"
              >
                {user ? t("nav.dashboard") : t("nav.register")}
              </Link>
              <Link
                href={user ? "/" : "/login"}
                onClick={() => {
                  haptic("tap");
                  onClose();
                }}
                className="pressable flex min-h-[52px] items-center justify-center rounded-2xl border border-line px-4 font-semibold text-ink"
              >
                {user ? t("nav.logout") : t("nav.login")}
              </Link>
            </div>

            {/* thumb zone: language + theme */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <div className="flex rounded-full border border-line bg-surface/60 p-1" role="group" aria-label={t("common.language")}>
                <button
                  onClick={() => {
                    haptic("tap");
                    setLocale("en");
                  }}
                  className={cn("rounded-full px-5 py-2 text-sm", locale === "en" ? "bg-gold text-[#171105]" : "text-muted")}
                  aria-pressed={locale === "en"}
                >
                  EN
                </button>
                <button
                  onClick={() => {
                    haptic("tap");
                    setLocale("am");
                  }}
                  className={cn("rounded-full px-5 py-2 font-ethiopic text-sm", locale === "am" ? "bg-gold text-[#171105]" : "text-muted")}
                  aria-pressed={locale === "am"}
                >
                  አማ
                </button>
              </div>
              <button
                onClick={() => {
                  haptic("tap");
                  cycleTheme();
                }}
                aria-label={t("common.theme")}
                className="pressable grid size-11 place-items-center rounded-full border border-line text-muted"
              >
                {theme === "dark" ? <MoonStar className="size-4" /> : theme === "black" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              <button
                onClick={async () => {
                  const r = await shareLink({ title: "Tatari ታታሪ" });
                  if (r === "copied") {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }
                }}
                aria-label={t("phone.quickMessage")}
                className="pressable grid size-11 place-items-center rounded-full border border-line text-muted"
              >
                <Share2 className="size-4" />
              </button>
            </div>
            {copied && <p className="mt-2 text-center text-xs text-green">{t("phone.copied")}</p>}

            {/* experience settings */}
            <div className="mt-8 rounded-2xl border border-line bg-surface/50 p-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">
                {t("phone.sectionSettings")}
              </h3>
              <SettingRow
                icon={<Zap className="size-4" />}
                title={t("phone.liteTitle")}
                desc={t("phone.liteDesc")}
                on={prefs.lite}
                onToggle={() => toggle({ lite: !prefs.lite })}
              />
              <SettingRow
                icon={<Hand className="size-4" />}
                title={t("phone.oneHandTitle")}
                desc={t("phone.oneHandDesc")}
                on={prefs.oneHand}
                onToggle={() => toggle({ oneHand: !prefs.oneHand })}
              />
              <SettingRow
                icon={<Vibrate className="size-4" />}
                title={t("phone.hapticsTitle")}
                desc={t("phone.hapticsDesc")}
                on={prefs.haptics}
                onToggle={() => toggle({ haptics: !prefs.haptics })}
              />
            </div>

            <p className="mt-auto pt-8 text-center text-[11px] text-muted">
              © {new Date().getFullYear()} Tatari · Designed &amp; developed by Joseph James
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SettingRow({
  icon,
  title,
  desc,
  on,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      role="switch"
      aria-checked={on}
      className="pressable flex w-full items-start gap-3 border-t border-line/60 py-3 text-start first:border-t-0"
    >
      <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${on ? "bg-gold-soft text-gold" : "bg-surface-2 text-muted"}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block text-xs leading-relaxed text-muted">{desc}</span>
      </span>
      <span
        className={`mt-1 inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${on ? "bg-gold" : "bg-surface-3"}`}
        aria-hidden="true"
      >
        <span className={`size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}
