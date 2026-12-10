import { cn } from "@/lib/utils";

/**
 * The Tatari Badge — verification ladder rendered as a forged-metal emblem.
 * Level 0-4; the tooltip explains exactly what was checked (no vague claims).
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
        <path
          d="M24 4 L41 13 V26 C41 36 33 42 24 45 C15 42 7 36 7 26 V13 Z"
          fill={fill}
          stroke={level === 0 ? "var(--line)" : "var(--gold-deep)"}
          strokeWidth="1.5"
        />
        {level > 0 && (
          <>
            <rect x="17" y="17" width="14" height="14" transform="rotate(45 24 24)" fill="none" stroke="#171105" strokeWidth="2" />
            <circle cx="24" cy="24" r="3.4" fill="#171105" />
          </>
        )}
        {level === 0 && (
          <circle cx="24" cy="24" r="7" fill="none" stroke="var(--muted)" strokeWidth="2" strokeDasharray="3 3" />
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
