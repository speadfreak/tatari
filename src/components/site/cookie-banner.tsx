"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/primitives";

export function CookieBanner() {
  const t = useT();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("tatari_consent")) setShow(true);
  }, []);

  if (!show) return null;
  return (
    <div className="fixed bottom-4 start-4 z-50 max-w-sm rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow)]">
      <div className="flex items-start gap-3">
        <Cookie className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">{t("cookie.title")}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{t("cookie.body")}</p>
          <div className="mt-3 flex items-center gap-3">
            <Button size="sm" onClick={() => { localStorage.setItem("tatari_consent", "essential"); setShow(false); }}>
              {t("cookie.accept")}
            </Button>
            <Link href="/cookies" className="text-xs text-muted underline underline-offset-4 hover:text-gold">
              {t("cookie.link")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
