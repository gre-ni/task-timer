import type { ReactNode } from "react";

/**
 * A headline figure. Not a chart — a single number's job is to be read, not
 * plotted, so it gets type weight instead of a mark.
 */
export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-medium uppercase tracking-wider text-faint">
        {label}
      </div>
      <div className="tnum text-2xl font-semibold mt-1 truncate">{value}</div>
      {hint && <div className="text-[12px] text-muted mt-0.5 truncate">{hint}</div>}
    </div>
  );
}
