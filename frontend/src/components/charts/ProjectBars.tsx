import { useState } from "react";
import { Link } from "react-router-dom";

import type { ProjectTotal } from "../../api/types";
import { BAR_FILL } from "../../theme/charts";
import { swatch } from "../../theme/palette";
import { formatTotal } from "../../utils/time";
import { projectIcon } from "../projectIcons";
import { ChartTooltip } from "./ChartTooltip";

interface Hover {
  x: number;
  y: number;
  item: ProjectTotal;
}

/**
 * Where the time went, longest first.
 *
 * One hue for every bar: the bar's length already encodes the magnitude, so
 * colouring bars per project would spend the identity channel re-encoding it.
 * Identity rides the coloured mark beside each name instead — the same rule
 * the rest of the app follows.
 */
export function ProjectBars({ projects }: { projects: ProjectTotal[] }) {
  const [hover, setHover] = useState<Hover | null>(null);

  if (projects.length === 0) {
    return (
      <p className="text-muted text-sm">
        No time logged yet. Start a timer and this fills in.
      </p>
    );
  }

  const max = projects.reduce((m, p) => Math.max(m, p.seconds), 0) || 1;

  return (
    <div className="relative space-y-3">
      {projects.map((p) => {
        const s = swatch(p.color);
        const Glyph = projectIcon(p.icon);
        const pct = Math.max(2, (p.seconds / max) * 100);

        const row = (
          <>
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <span className="flex items-center gap-1.5 min-w-0">
                <Glyph
                  width={13}
                  height={13}
                  className="shrink-0"
                  style={{ color: s.dot }}
                />
                <span className="truncate text-[13px]">{p.name}</span>
              </span>
              <span className="tnum text-[13px] font-medium shrink-0">
                {formatTotal(p.seconds)}
              </span>
            </div>
            {/* 8px bar, 4px rounded data-end, grown from a single baseline. */}
            <div className="h-2 rounded-full bg-ink/[0.05] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width]"
                style={{ width: `${pct}%`, backgroundColor: BAR_FILL }}
              />
            </div>
          </>
        );

        const onEnter = (e: React.MouseEvent | React.FocusEvent) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          setHover({ x: r.left + r.width / 2, y: r.top, item: p });
        };

        return p.id == null ? (
          <div
            key="none"
            onMouseEnter={onEnter}
            onMouseLeave={() => setHover(null)}
          >
            {row}
          </div>
        ) : (
          <Link
            key={p.id}
            to={`/projects/${p.id}`}
            className="block rounded-lg"
            onMouseEnter={onEnter}
            onMouseLeave={() => setHover(null)}
            onFocus={onEnter}
            onBlur={() => setHover(null)}
          >
            {row}
          </Link>
        );
      })}

      {hover && (
        <ChartTooltip
          x={hover.x}
          y={hover.y}
          value={formatTotal(hover.item.seconds)}
          label={hover.item.name}
        />
      )}
    </div>
  );
}
