import { AlertTriangle, FlaskConical, ShieldQuestion } from "lucide-react";
import { cn } from "@/lib/utils";

/** Rendered wherever match scores are shown — non-negotiable disclaimer. */
export function MatchDisclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl border border-line bg-surface/70 p-3 text-xs leading-relaxed text-muted", className)}>
      <ShieldQuestion className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
      <span>
        A match is a starting point, not a guarantee of qualification, safety or suitability. Always verify and use your own judgment.
      </span>
    </p>
  );
}

/** Marks clearly-labeled sample content (only shown when SEED_DEMO_DATA is on). */
export function SampleBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-red/40 bg-red-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red",
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      Sample
    </span>
  );
}

/** Honest "feature not yet connected" note. */
export function HonestNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl border border-gold/30 bg-gold-soft p-3 text-xs leading-relaxed text-ink/80", className)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
