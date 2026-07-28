import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const EDGE = 8;

/**
 * Floating readout for hover and keyboard focus.
 *
 * Value leads, label follows: the reader already knows which mark they are on
 * and wants the number. Positioned in viewport coordinates so it escapes any
 * scrolling or clipped chart container, then clamped to the viewport — a
 * centre-anchored tooltip on a mark near the right edge would otherwise hang
 * past it and widen the page.
 */
export function ChartTooltip({
  x,
  y,
  value,
  label,
}: {
  x: number;
  y: number;
  value: string;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(x);

  useLayoutEffect(() => {
    const width = ref.current?.offsetWidth ?? 0;
    const half = width / 2;
    const min = EDGE + half;
    const max = window.innerWidth - EDGE - half;
    setLeft(max < min ? window.innerWidth / 2 : Math.min(Math.max(x, min), max));
  }, [x, value, label]);

  // Portalled for the same reason the modal is: the shell's fade-in leaves a
  // transform on <main>, which becomes the containing block for position:fixed
  // and would offset these viewport coordinates by the content area's origin.
  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 shadow-lift whitespace-nowrap"
      style={{ left, top: Math.max(y - 8, EDGE) }}
    >
      <div className="tnum text-[13px] font-semibold text-canvas leading-tight">
        {value}
      </div>
      <div className="text-[11px] text-canvas/70 leading-tight">{label}</div>
    </div>,
    document.body
  );
}
