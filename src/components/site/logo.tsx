import { cn } from "@/lib/utils";

/** Tatari mark — tibeb diamond with weave ticks (Ethiopian flag colors as accents only). */
export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <rect x="10.5" y="10.5" width="27" height="27" transform="rotate(45 24 24)" stroke="var(--gold)" strokeWidth="2.6" />
      <rect x="15" y="15" width="18" height="18" stroke="var(--green)" strokeWidth="2.2" />
      <rect x="19" y="19" width="10" height="10" transform="rotate(45 24 24)" stroke="var(--gold)" strokeWidth="2" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        const x1 = 24 + 21.5 * Math.cos(a);
        const y1 = 24 + 21.5 * Math.sin(a);
        const x2 = 24 + 25 * Math.cos(a);
        const y2 = 24 + 25 * Math.sin(a);
        return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--gold)" strokeWidth="2" />;
      })}
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={compact ? 30 : 34} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-wide">TATARI</span>
        <span className="font-ethiopic text-[11px] text-gold" lang="am">
          ታታሪ
        </span>
      </span>
    </span>
  );
}
