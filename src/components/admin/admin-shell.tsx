"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { LogoMark } from "@/components/site/logo";
import { RefreshButton } from "@/components/site/refresh";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  BadgeCheck, ExternalLink, FileClock, FileText, Flag, Inbox, LayoutDashboard, Settings,
  ShieldAlert, Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Users, BadgeCheck, Flag, FileText, Inbox, Settings, FileClock, ShieldAlert,
};

export type AdminLink = { href: string; label: string; icon: keyof typeof ICONS };

/**
 * Admin console shell — deliberately NOTHING like the user dashboards.
 * Dark command-center chrome, shield identity, audit strip, different
 * typography hierarchy: any admin knows instantly where they are, and a
 * normal user can never confuse this with "My Tatari".
 */
export function AdminShell({
  links,
  user,
  children,
}: {
  links: AdminLink[];
  user: { name: string; role: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useT();

  return (
    <div className="admin-console min-h-dvh bg-bg text-ink" data-admin-console="true">
      {/* Command bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl border border-gold/40 bg-gold/10">
              <ShieldAlert className="size-5 text-gold" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-sm font-bold tracking-wide">
                TATARI <span className="text-gold">ADMIN</span>
              </p>
              <p className="text-[10px] uppercase tracking-widest text-white/50">
                {t("admin.consoleTag")}
              </p>
            </div>
            <span className="ms-1 rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gold">
              {t("admin.title")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <RefreshButton className="min-h-[40px] border-white/15 px-3 text-white/70 hover:border-gold hover:text-gold" />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-white/70 transition-colors hover:border-gold hover:text-gold sm:inline-flex"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              {t("admin.viewPublicSite")}
            </Link>
            <div className="hidden text-end sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="flex items-center justify-end gap-1 text-[10px] uppercase tracking-wider text-gold/80">
                <ShieldAlert className="size-3" aria-hidden="true" />
                {user.role.replace("_", " ")}
              </p>
            </div>
            <form action={logoutAction}>
              <button className="rounded-full border border-white/15 px-4 py-2 text-xs text-white/70 transition-colors hover:border-red hover:text-red">
                {t("common.logout")}
              </button>
            </form>
          </div>
        </div>
        {/* Audit strip — always visible in the console */}
        <div className="border-t border-white/5 bg-gold/5">
          <p className="mx-auto max-w-7xl px-4 py-1.5 text-[11px] text-gold/80 sm:px-6">
            {t("admin.auditStrip")}
          </p>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav className="sticky top-36 space-y-1" aria-label="Admin">
            {links.map((l) => {
              const Icon = ICONS[l.icon] ?? LayoutDashboard;
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors",
                    active
                      ? "border border-gold/40 bg-gold/15 font-semibold text-gold"
                      : "text-white/60 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {l.label}
                </Link>
              );
            })}
            <div className="mt-4 border-t border-white/10 pt-4">
              <Link
                href="/dashboard"
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white"
              >
                <LayoutDashboard className="size-4" aria-hidden="true" />
                {t("admin.myDashboard")}
              </Link>
              <Link
                href="/"
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                {t("admin.viewPublicSite")}
              </Link>
            </div>
          </nav>
        </aside>

        <nav
          className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-white/10 bg-black/90 backdrop-blur lg:hidden"
          aria-label="Admin"
        >
          {links.slice(0, 5).map((l) => {
            const Icon = ICONS[l.icon] ?? LayoutDashboard;
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-[10px]",
                  active ? "text-gold" : "text-white/50",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {l.label.split(" ")[0]}
              </Link>
            );
          })}
        </nav>

        <main id="main" className="min-w-0 flex-1 pb-24 lg:pb-6">
          {children}
          <footer className="mt-12 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-white/40">
            <LogoMark size={16} variant="mono" />
            <span>Tatari Admin · v0.1</span>
            <span aria-hidden="true">·</span>
            <span>{t("admin.auditStrip")}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
