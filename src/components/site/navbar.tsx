"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Menu, Moon, MoonStar, Sun, UserRound } from "lucide-react";
import { useT, useLocale } from "@/lib/i18n";
import { useTheme } from "@/components/site/providers";
import { Logo } from "@/components/site/logo";
import { Button } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { ADMIN_ROLES } from "@/lib/rbac";
import type { Role } from "@prisma/client";
import { cn } from "@/lib/utils";

export type NavUser = { name: string; role: Role } | null;

export function Navbar({ user }: { user: NavUser }) {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const { theme, setTheme, cycleTheme } = useTheme();
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  const links = [
    { href: "/workers", label: t("nav.workers") },
    { href: "/business", label: t("nav.business") },
    { href: "/services", label: t("nav.services") },
    { href: "/tools", label: t("tools.title") },
    { href: "/about", label: t("nav.about") },
    { href: "/pricing", label: t("nav.pricing") },
  ];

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

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-[#171105]">
        Skip to content
      </a>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-all duration-300",
          scrolled ? "glass border-b border-line py-2 shadow-[var(--shadow)]" : "bg-transparent py-4",
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Tatari home" className="rounded-lg">
            <Logo compact={scrolled} />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm transition-colors hover:text-gold",
                  pathname.startsWith(l.href) ? "text-gold" : "text-muted",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            {/* Language switcher */}
            <div className="hidden items-center rounded-full border border-line bg-surface/60 p-1 text-xs sm:flex" role="group" aria-label={t("common.language")}>
              <button
                onClick={() => setLocale("en")}
                className={cn("rounded-full px-4 py-2 transition-colors", locale === "en" ? "bg-gold text-[#171105]" : "text-muted hover:text-ink")}
                aria-pressed={locale === "en"}
              >
                EN
              </button>
              <button
                onClick={() => setLocale("am")}
                className={cn("rounded-full px-4 py-2 font-ethiopic transition-colors", locale === "am" ? "bg-gold text-[#171105]" : "text-muted hover:text-ink")}
                aria-pressed={locale === "am"}
              >
                አማ
              </button>
            </div>

            {/* Theme toggle — dark → black (OLED) → light */}
            <button
              onClick={cycleTheme}
              aria-label={t("common.theme")}
              title={t("common.theme")}
              className="pressable grid size-11 place-items-center rounded-full border border-line text-muted transition-colors hover:border-gold hover:text-gold"
            >
              {theme === "dark" ? <MoonStar className="size-4" /> : theme === "black" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>

            {user ? (
              /* Single dashboard button — the old outline + filled pair
                  both read "My dashboard", which looked broken. */
              <Link href={dashboardHref} className="hidden lg:block">
                <Button size="sm">
                  <UserRound className="size-4" aria-hidden="true" />
                  {t("nav.dashboard")}
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden lg:block">
                  <Button variant="ghost" size="sm">{t("nav.login")}</Button>
                </Link>
                <Link href="/register" className="hidden lg:block">
                  <Button size="sm">{t("nav.register")}</Button>
                </Link>
              </>
            )}

            {/* Mobile menu */}
            <button onClick={() => setOpen(true)} aria-label="Menu" className="pressable grid size-11 place-items-center rounded-full border border-line text-ink lg:hidden">
              <Menu className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-auto bottom-4 max-w-[calc(100vw-2rem)] translate-y-0 p-5" hideClose>
          <DialogTitle className="mb-3 text-base">Tatari</DialogTitle>
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links.map((l) => (
              <DialogClose asChild key={l.href}>
                <Link href={l.href} className="rounded-xl px-3 py-2.5 text-base hover:bg-surface-2">
                  {l.label}
                </Link>
              </DialogClose>
            ))}
            <hr className="my-2 border-line" />
            <DialogClose asChild>
              <Link href={user ? dashboardHref : "/register"} className="rounded-xl px-3 py-2.5 text-base font-semibold text-gold hover:bg-surface-2">
                {user ? t("nav.dashboard") : t("nav.register")}
              </Link>
            </DialogClose>
            <DialogClose asChild>
              <Link href={user ? "/" : "/login"} className="rounded-xl px-3 py-2.5 text-base hover:bg-surface-2">
                {user ? t("nav.logout") : t("nav.login")}
              </Link>
            </DialogClose>
            <div className="mt-2 flex items-center gap-2">
              <button onClick={() => setLocale("en")} className={cn("rounded-full border px-3 py-1.5 text-xs", locale === "en" ? "border-gold text-gold" : "border-line text-muted")}>EN</button>
              <button onClick={() => setLocale("am")} className={cn("rounded-full border px-3 py-1.5 font-ethiopic text-xs", locale === "am" ? "border-gold text-gold" : "border-line text-muted")}>አማ</button>
              <button onClick={cycleTheme} className="ms-auto rounded-full border border-line px-3 py-1.5 text-xs text-muted">
                {theme === "dark" ? "☀ Light" : theme === "black" ? "◐ Smoky" : "☾ Dark"}
              </button>
            </div>
          </nav>
        </DialogContent>
      </Dialog>
    </>
  );
}
