"use client";

import * as React from "react";
import { Share2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { shareLink } from "@/lib/share";
import { haptic } from "@/lib/haptics";
import { CopyToast } from "@/components/phone/install-card";

/**
 * Web Share API button for job and professional cards — native share
 * sheet on phones, copy-link fallback with a confirmation pill.
 */
export function ShareButton({
  title,
  text,
  url,
  className,
}: {
  title: string;
  text?: string;
  url?: string;
  className?: string;
}) {
  const t = useT();
  const [copied, setCopied] = React.useState(false);

  const onShare = async () => {
    haptic("tap");
    const r = await shareLink({ title, text, url });
    if (r === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <>
      <button
        onClick={onShare}
        aria-label={t("phone.quickMessage")}
        title={t("phone.quickMessage")}
        className={
          className ??
          "pressable grid size-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-gold hover:text-gold"
        }
      >
        <Share2 className="size-4" aria-hidden="true" />
      </button>
      <CopyToast show={copied} />
    </>
  );
}
