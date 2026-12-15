import { cn } from "@/lib/utils";

/**
 * The Tatari Badge — verification ladder rendered as a forged-metal emblem
 * with the diamond-frame (Lalibela-inspired) trust geometry: nested
 * lozenges + a bold check. Level 0-4; the tooltip explains exactly what
 * was checked (no vague claims).
 */
const LEVEL_INFO = [
  { label: "L0", name: "Unverified", checked: "Self-declared profile — no checks yet" },
  { label: "L1", name: "Phone verified", checked: "Phone number ownership confirmed" },
  { label: "L2", name: "Identity verified", checked: "Admin-reviewed identity document (secure storage)" },
  { label: "L3", name: "Skill verified", checked: "Passed a Skills Check (trial / quiz / portfolio review)" },
  { label: "L4", name: "Employer-endorsed", checked: "Endorsed via completed, legitimate jobs with reviews" },
];

export function TatariBadge({ level, size = 44, withLabel = true }: { level: number; size?: number; withLabel?: boolean }) {
  const info = LEVEL_INFO[Math.max(0, Math.min(4, level))];
  const fill = level === 0 ? "var(--surface-2)" : "var(--gold)";
  return (
    <span className="group/badge inline-flex items-center gap-2" title={`Tatari Badge — ${info.name}. Checked: ${info.checked}`}>
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="badge-metal shrink-0 rounded-[10px] p-1">
        {/* outer Lalibela lozenge — gold plate for verified levels */}
        <path
          d="M24 4.5L43.5 24 24 43.5 4.5 24Z"
          fill={level === 0 ? "none" : fill}
          stroke={level === 0 ? "var(--muted)" : "var(--gold-deep)"}
          strokeWidth={level === 0 ? 1.6 : 2}
          strokeDasharray={level === 0 ? "3.5 3.5" : undefined}
          strokeLinejoin="miter"
        />
        {level > 0 && (
          <>
            {/* inner lozenge lattice */}
            <path
              d="M24 12.5L35.5 24 24 35.5 12.5 24Z"
              fill="none"
              stroke="#171105"
              strokeWidth="1.8"
            />
            {/* the check */}
            <path
              d="M18.5 24.5L22.5 28.5L30.5 20.5"
              fill="none"
              stroke="#171105"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {level === 0 && (
          <circle cx="24" cy="24" r="5" fill="none" stroke="var(--muted)" strokeWidth="1.8" strokeDasharray="2.5 2.5" />
        )}
      </svg>
      {withLabel && (
        <span className="flex flex-col leading-tight">
          <span className="text-xs font-semibold text-ink">{info.name}</span>
          <span className="text-[10px] text-muted">{info.label}</span>
        </span>
      )}
    </span>
  );
}

export function BadgeRow({ level }: { level: number }) {
  return (
    <div className="flex flex-col gap-2">
      {[4, 3, 2, 1, 0].map((l) => (
        <div
          key={l}
          className={cn(
            "flex items-center gap-3 rounded-xl border px-3 py-2.5",
            l === level ? "border-gold/50 bg-gold-soft" : "border-line bg-surface/60",
          )}
        >
          <TatariBadge level={l} withLabel={false} size={36} />
          <div>
            <p className="text-sm font-medium">{LEVEL_INFO[l].name}</p>
            <p className="text-xs text-muted">{LEVEL_INFO[l].checked}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
