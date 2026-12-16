"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";
import { Logo } from "@/components/site/logo";
import { Separator } from "@/components/ui/primitives";

export function Footer() {
  const t = useT();
  const year = new Date().getFullYear();

  const cols: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: t("footer.product"),
      links: [
        { href: "/workers", label: t("nav.workers") },
        { href: "/business", label: t("nav.business") },
        { href: "/services", label: t("nav.services") },
        { href: "/browse", label: t("nav.browse") },
        { href: "/pricing", label: t("nav.pricing") },
      ],
    },
    {
      title: t("footer.company"),
      links: [
        { href: "/about", label: t("nav.about") },
        { href: "/stories", label: t("nav.stories") },
        { href: "/partners", label: t("nav.partners") },
        { href: "/trust", label: t("nav.trust") },
        { href: "/tools", label: t("tools.title") },
        { href: "/safety", label: t("safety.title") },
        { href: "/insurance", label: t("insurance.title") },
        { href: "/insights", label: t("insights.title") },
        { href: "/line", label: "Tatari Line" },
      ],
    },
    {
      title: t("footer.support"),
      links: [
        { href: "/help", label: t("nav.help") },
        { href: "/contact", label: t("nav.contact") },
        { href: "/login", label: t("nav.login") },
        { href: "/register", label: t("nav.register") },
      ],
    },
    {
      title: t("footer.legal"),
      links: [
        { href: "/terms", label: t("legal.termsTitle") },
        { href: "/privacy", label: t("legal.privacyTitle") },
        { href: "/cookies", label: t("legal.cookiesTitle") },
      ],
    },
  ];

  return (
    <footer className="border-t border-line bg-surface/40">
      <div className="tibeb-thin" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="space-y-4">
            <Logo />
            {/* Official brand tagline — EN + አማርኛ, both always visible
                (docs/BRAND_GUIDELINES.md § tagline). */}
            <p className="font-display text-sm font-semibold text-gold">
              {t("common.tagline")}
              <span className="font-ethiopic ms-2 text-gold/90" lang="am">{t("common.taglineAm")}</span>
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted">{t("footer.mission")}</p>
            <p className="font-ethiopic text-sm text-gold/90">{t("footer.langNote")}</p>
            <p className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-muted">
              <span className="size-1.5 animate-pulse-soft rounded-full bg-green" aria-hidden="true" />
              {t("footer.launchCity")}
            </p>
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title} className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">{c.title}</h3>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-ink/80 transition-colors hover:text-gold">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <Separator className="my-8" />
        <div className="flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
          <p>{t("footer.rights", { year })}</p>
          <p className="text-gold/90">{t("footer.credit")}</p>
        </div>
      </div>
    </footer>
  );
}
