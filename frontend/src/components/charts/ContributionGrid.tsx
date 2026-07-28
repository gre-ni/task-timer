import { useRef, useState } from "react";

import type { DayBucket } from "../../api/types";
import { HEAT_RAMP, heatLevel } from "../../theme/charts";
import { formatTotal } from "../../utils/time";
import { ChartTooltip } from "./ChartTooltip";

const CELL = 11;
const GAP = 2; // the surface gap that separates touching marks
const ROWS = 7;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Monday-first row index, so weeks read as columns. */
function rowOf(iso: string): number {
  return (new Date(`${iso}T00:00:00`).getDay() + 6) % 7;
}

function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

interface Hover {
  x: number;
  y: number;
  day: DayBucket;
}

/**
 * A year of effort as a heat grid — the accumulation view.
 *
 * Consistency is the thing being rewarded, so every day with any time on it
 * gets at least the first level: a five-minute day must not read as an empty
 * one. There is no goal and no completion percentage by design; the product's
 * claim is that effort counts even when nothing finishes.
 */
export function ContributionGrid({ days }: { days: DayBucket[] }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const [active, setActive] = useState<number>(days.length - 1);
  const gridRef = useRef<HTMLDivElement>(null);

  if (days.length === 0) return null;

  const max = days.reduce((m, d) => Math.max(m, d.seconds), 0);
  const leadingBlanks = rowOf(days[0].date);
  const columns = Math.ceil((leadingBlanks + days.length) / ROWS);

  const show = (index: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setHover({ x: r.left + r.width / 2, y: r.top, day: days[index] });
  };

  // Roving focus: the grid is a single tab stop and arrows walk the cells,
  // rather than putting 371 stops in the page's tab order.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const delta =
      e.key === "ArrowUp" ? -1
      : e.key === "ArrowDown" ? 1
      : e.key === "ArrowLeft" ? -ROWS
      : e.key === "ArrowRight" ? ROWS
      : 0;
    if (!delta) return;
    e.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, active + delta));
    setActive(next);
    const cell = gridRef.current?.querySelector<HTMLElement>(
      `[data-index="${next}"]`
    );
    if (cell) {
      cell.focus();
      show(next, cell);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div
          className="flex flex-col shrink-0 pt-0.5"
          style={{ gap: GAP, width: 28 }}
          aria-hidden
        >
          {WEEKDAYS.map((d, i) => (
            <div
              key={d}
              className="text-[10px] text-faint leading-none flex items-center"
              style={{ height: CELL }}
            >
              {i % 2 === 0 ? d : ""}
            </div>
          ))}
        </div>

        {/* min-w-0 lets this shrink inside the flex row; without it the
            grid would push the page wider instead of scrolling itself. */}
        <div className="min-w-0 overflow-x-auto pb-1">
          <div
            ref={gridRef}
            role="grid"
            aria-label="Daily effort over the past year"
            tabIndex={0}
            onKeyDown={onKeyDown}
            onBlur={() => setHover(null)}
            className="grid grid-flow-col rounded"
            style={{
              gridTemplateRows: `repeat(${ROWS}, ${CELL}px)`,
              gridTemplateColumns: `repeat(${columns}, ${CELL}px)`,
              gap: GAP,
            }}
          >
            {Array.from({ length: leadingBlanks }, (_, i) => (
              <div key={`blank-${i}`} aria-hidden />
            ))}
            {days.map((day, index) => {
              const level = heatLevel(day.seconds, max);
              const label = `${longDate(day.date)}: ${
                day.seconds > 0 ? formatTotal(day.seconds) : "nothing logged"
              }`;
              return (
                <div
                  key={day.date}
                  data-index={index}
                  role="gridcell"
                  aria-label={label}
                  title={label}
                  tabIndex={index === active ? 0 : -1}
                  onMouseEnter={(e) => show(index, e.currentTarget)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={(e) => show(index, e.currentTarget)}
                  className="rounded-[2px] cursor-default transition-[outline] outline-offset-1"
                  style={{ backgroundColor: HEAT_RAMP[level] }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-faint">
        <span>Less</span>
        {HEAT_RAMP.map((c) => (
          <span
            key={c}
            className="rounded-[2px]"
            style={{ backgroundColor: c, width: CELL, height: CELL }}
          />
        ))}
        <span>More</span>
      </div>

      {hover && (
        <ChartTooltip
          x={hover.x}
          y={hover.y}
          value={
            hover.day.seconds > 0 ? formatTotal(hover.day.seconds) : "Nothing logged"
          }
          label={longDate(hover.day.date)}
        />
      )}
    </div>
  );
}
