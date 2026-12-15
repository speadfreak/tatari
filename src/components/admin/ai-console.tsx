"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/primitives";

type Feature = { feature: string; enabled: boolean };

export function AiFeatureFlags({ features, canManage }: { features: Feature[]; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [busy, setBusy] = React.useState<string | null>(null);

  const toggle = (feature: string, next: boolean) => {
    setBusy(feature);
    start(async () => {
      await fetch("/api/admin/ai-flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature, enabled: next }),
      });
      setBusy(null);
      router.refresh();
    });
  };

  return (
    <div className="mt-4 space-y-2">
      {features.map((f) => (
        <div key={f.feature} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
          <div>
            <p className="text-sm font-medium">{f.feature}</p>
            <p className="text-[11px] text-muted">{f.enabled ? "enabled" : "disabled (rule-based fallback stays available)"}</p>
          </div>
          {canManage && (
            <Button
              type="button"
              size="sm"
              variant={f.enabled ? "outline" : "gold"}
              disabled={pending && busy === f.feature}
              onClick={() => toggle(f.feature, !f.enabled)}
            >
              {f.enabled ? "Disable" : "Enable"}
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}
