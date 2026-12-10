import * as React from "react";

/** Small form primitives kept together to avoid prop-drift. */
export { Input, Textarea, Select, Label, Button } from "@/components/ui/primitives";

export function Checkbox({
  id,
  name,
  label,
  defaultChecked,
}: {
  id: string;
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 rounded-xl border border-line bg-surface/70 p-4">
      <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} className="size-4 accent-[var(--gold)]" />
      <span className="text-sm">{label}</span>
    </label>
  );
}
