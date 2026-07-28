import { useMemo, useState } from "react";

import type { DayBucket } from "../../api/types";
import { BAR_FILL, HEAT_RAMP } from "../../theme/charts";
import { formatTotal } from "../../utils/time";
import { ChartTooltip } from "./ChartTooltip";

interface Week {
  start: string;
  seconds: number;
}

function toWeeks(days: DayBucket[], count: number): Week[] {
  const weeks: Week[] = [];
  // Walk back from the newest day so the final bucket is the current week.
  for (let end = days.length; end > 0 && weeks.length < count; end -= 7) {
    const slice = days.slice(Math.max(0, end - 7), end);
    weeks.unshift({
      start: slice[0]?.date ?? "",
      seconds: slice.reduce((sum, d) => sum + d.seconds, 0),
    });
  }
  return weeks;
}

/** Recent weeks as columns — a project's trend at a glance. */
export function WeeklyBars({
  days,
  weeks = 12,
  height = 48,
}: {
  days: DayBucket[];
  weeks?: number;
  height?: number;
}) {
  const [hover, setHover] = useState<{ x: number; y: number; week: Week } | null>(
    null
  );
  const data = useMemo(() => toWeeks(days, weeks), [days, weeks]);
  const max = data.reduce((m, w) => Math.max(m, w.seconds), 0);

  if (data.length === 0) return null;

  return (
    <div className="relative">
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((w) => {
          const ratio = max > 0 ? w.seconds / max : 0;
          const label = `Week of ${new Date(
            `${w.start}T00:00:00`
          ).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
          return (
            <div
              key={w.start}
              tabIndex={0}
              role="img"
              aria-label={`${label}: ${
                w.seconds > 0 ? formatTotal(w.seconds) : "nothing logged"
              }`}
              onMouseEnter={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHover({ x: r.left + r.width / 2, y: r.top, week: w });
              }}
              onMouseLeave={() => setHover(null)}
              onFocus={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHover({ x: r.left + r.width / 2, y: r.top, week: w });
              }}
              onBlur={() => setHover(null)}
              // The hit target is the full column height, not the painted bar.
              className="flex-1 min-w-[6px] max-w-[18px] h-full flex items-end rounded-sm"
            >
              <div
                className="w-full rounded-t-[3px]"
                style={{
                  height: `${Math.max(ratio * 100, w.seconds > 0 ? 8 : 3)}%`,
                  backgroundColor: w.seconds > 0 ? BAR_FILL : HEAT_RAMP[0],
                }}
              />
            </div>
          );
        })}
      </div>

      {hover && (
        <ChartTooltip
          x={hover.x}
          y={hover.y}
          value={
            hover.week.seconds > 0
              ? formatTotal(hover.week.seconds)
              : "Nothing logged"
          }
          label={`Week of ${new Date(
            `${hover.week.start}T00:00:00`
          ).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
        />
      )}
    </div>
  );
}
