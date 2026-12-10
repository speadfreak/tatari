"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { Home, Search, Wrench, MessageCircle, LayoutGrid } from "lucide-react";
import { useT } from "@/lib/i18n";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", icon: Home, key: "navHome" },
  { href: "/browse", icon: Search, key: "navBrowse" },
  { href: "/services", icon: Wrench, key: "navServices" },
  { href: "chat", icon: MessageCircle, key: "navChat" },
  { href: "menu", icon: LayoutGrid, key: "navMenu" },
] as const;

/**
 * Glass bottom navigation for the public site — floating smoke-glass bar
 * with a gold indicator that slides between tabs. Hides on scroll down,
 * returns on scroll up. Safe-area aware; 48px+ touch targets.
 */
export function PhoneBottomNav({ onMenu }: { onMenu: () => void }) {
  const t = useT();
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = React.useState(false);

  useMotionValueEvent(scrollY, "change", (v) => {
    const prev = scrollY.getPrevious() ?? 0;
    const goingDown = v > prev && v > 90;
    setHidden(goingDown);
  });

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const activate = () => haptic("tap");

  return (
    <nav
      className={`bottom-nav lg:hidden ${hidden ? "hide" : ""}`}
      aria-label={t("phone.navMenu")}
    >
      <div className="bottom-nav-inner safe-b">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.href !== "chat" && tab.href !== "menu" && isActive(tab.href);
          const inner = (
            <span className="relative flex min-h-[54px] w-full flex-col items-center justify-center gap-1 px-1 py-1.5">
              {active && (
                <span
                  className="absolute inset-x-3 top-0 h-[3px] rounded-full bg-gold shadow-[0_0_12px_rgba(232,163,23,0.7)]"
                  aria-hidden="true"
                />
              )}
              <Icon className={cn("size-5 transition-colors", active ? "text-gold" : "text-muted")} aria-hidden="true" />
              <span className={cn("text-[10px] font-medium", active ? "text-gold" : "text-muted")}>
                {t(`phone.${tab.key}`)}
              </span>
            </span>
          );
          if (tab.href === "chat") {
            return (
              <button
                key={tab.key}
                onClick={() => {
                  activate();
                  window.dispatchEvent(new CustomEvent("tatari:chat-open"));
                }}
                className="flex-1"
                aria-label={t("phone.navChat")}
              >
                {inner}
              </button>
            );
          }
          if (tab.href === "menu") {
            return (
              <button
                key={tab.key}
                onClick={() => {
                  activate();
                  onMenu();
                }}
                className="flex-1"
                aria-label={t("phone.navMenu")}
              >
                {inner}
              </button>
            );
          }
          return (
            <Link
              key={tab.key}
              href={tab.href}
              onClick={activate}
              className="flex-1"
              aria-current={active ? "page" : undefined}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
