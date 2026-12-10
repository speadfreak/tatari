"use client";

import * as React from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

export type StickyAction = {
  label: string;
  href: string;
  primary?: boolean;
};

/**
 * Sticky bottom CTA bar — keeps the page's primary action in thumb reach
 * on phones. Sits above the public bottom nav; desktop renders nothing.
 */
export function StickyCTA({ actions }: { actions: StickyAction[] }) {
  const t = useT();
  if (!actions.length) return null;
  return (
    <div className="sticky-cta lg:hidden" role="complementary" aria-label={t("common.learnMore")}>
      <div className={cn("mx-auto flex max-w-xl gap-3", actions.length > 1 && "grid grid-cols-2")}>
        {actions.map((a) => (
          <Link
            key={a.href + a.label}
            href={a.href}
            onClick={() => haptic("tap")}
            className={cn(
              "pressable flex min-h-[52px] items-center justify-center rounded-2xl px-4 text-center text-sm font-bold",
              a.primary
                ? "bg-gold text-[#171105] shadow-[0_10px_30px_-10px_rgba(232,163,23,0.65)]"
                : "border border-line bg-surface/90 text-ink",
            )}
          >
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
