"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/site/logo";
import { RefreshButton } from "@/components/site/refresh";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import {
  BellRing, CalendarCheck2, LayoutDashboard, Search, Settings, UserRound, Wallet,
  ClipboardList, FilePlus2, Building2, UsersRound, CalendarPlus, FileText, UserCheck, Zap, Gauge,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, UserRound, Wallet, CalendarCheck2, BellRing, Settings,
  ClipboardList, FilePlus2, Building2, UsersRound, CalendarPlus, Search, FileText, UserCheck,
  Zap, Gauge,
};

export type ShellLink = { href: string; label: string; icon: keyof typeof ICONS };

const ROLE_LABELS: Record<string, string> = {
  WORKER: "nav.roleWorkerShort",
  AGENT: "nav.roleAgentShort",
  EMPLOYER_OWNER: "nav.roleEmployerShort",
  CUSTOMER: "nav.roleCustomerShort",
};

/**
 * User workspace shell — warm marketplace identity ("My Tatari"), a role
 * chip and an explicit back-to-site link. Deliberately lighter and warmer
 * than the dark admin console so the two can never be confused.
 */
export function AppShell({
  links,
  user,
  title,
  children,
}: {
  links: ShellLink[];
  user: { name: string; role: string };
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useT();
  const roleKey = ROLE_LABELS[user.role];

  return (
    <div className="min-h-dvh">
      <header className="glass sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" aria-label="Tatari home"><Logo compact /></Link>
            <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
            <span className="hidden truncate text-sm font-semibold sm:block">{title}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <RefreshButton className="min-h-[40px] px-3" />
            <div className="hidden text-end sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">
                {roleKey ? t(roleKey) : user.role.replace("_", " ")}
              </p>
            </div>
            <form action={logoutAction}>
              <button className="rounded-full border border-line px-4 py-2 text-xs text-muted transition-colors hover:border-gold hover:text-gold">
                {t("common.logout")}
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        {/* Sidebar */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav className="sticky top-24 space-y-1" aria-label={title}>
            {links.map((l) => {
              const Icon = ICONS[l.icon] ?? LayoutDashboard;
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors",
                    active ? "bg-gold-soft font-semibold text-gold" : "text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-line bg-surface/95 backdrop-blur lg:hidden" aria-label={title}>
          {links.slice(0, 4).map((l) => {
            const Icon = ICONS[l.icon] ?? LayoutDashboard;
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-[10px]",
                  active ? "text-gold" : "text-muted",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {l.label}
              </Link>
            );
          })}
        </nav>

        {/* Main */}
        <main id="main" className="min-w-0 flex-1 pb-24 lg:pb-6">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
            {roleKey && (
              <span className="rounded-full border border-gold/40 bg-gold-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gold">
                {t(roleKey)}
              </span>
            )}
          </div>
          <p className="mb-6 text-xs text-muted">
            <Link href="/" className="hover:text-gold hover:underline">{t("nav.backToSite")}</Link>
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
