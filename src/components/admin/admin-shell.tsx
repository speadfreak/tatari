"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/site/logo";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  BadgeCheck, FileClock, FileText, Flag, Inbox, LayoutDashboard, Settings, ShieldAlert, Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Users, BadgeCheck, Flag, FileText, Inbox, Settings, FileClock, ShieldAlert,
};

export type AdminLink = { href: string; label: string; icon: keyof typeof ICONS };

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
    <div className="min-h-dvh">
      <header className="glass sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="Tatari home"><Logo compact /></Link>
            <span className="rounded-full border border-gold/40 bg-gold-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gold">
              {t("admin.title")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-end sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">{user.role.replace("_", " ")}</p>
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
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav className="sticky top-24 space-y-1" aria-label="Admin">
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

        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-line bg-surface/95 backdrop-blur lg:hidden">
          {links.slice(0, 5).map((l) => {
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
                {l.label.split(" ")[0]}
              </Link>
            );
          })}
        </nav>

        <main id="main" className="min-w-0 flex-1 pb-24 lg:pb-6">
          {children}
        </main>
      </div>
    </div>
  );
}
