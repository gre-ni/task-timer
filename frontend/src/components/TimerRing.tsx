import type { ReactNode } from "react";

/**
 * Progress ring around the pomodoro countdown.
 *
 * The arc is drawn in the phase's own `dot` colour, which clears 3:1 against
 * that phase's tint. The track behind it is deliberately faint: the exact
 * remaining time is stated by the numeral inside the ring and again as clock
 * times beneath it, so the ring is a redundant, at-a-glance encoding rather
 * than the only way to read the value.
 *
 * Rotated -90° so zero starts at twelve o'clock, and the arc *shrinks* as time
 * runs out — the shape itself should say "less left", not "more done".
 */
export function TimerRing({
  fraction,
  color,
  children,
  size = 300,
  stroke = 6,
}: {
  /** Remaining share of the phase, 0–1. */
  fraction: number;
  color: string;
  children: ReactNode;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, fraction));

  return (
    <div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden
        focusable="false"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(31,28,25,0.12)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          // Only the length animates; a transition on the colour as well would
          // smear the change of phase.
          style={{ transition: "stroke-dashoffset 0.4s linear" }}
        />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

/**
 * Rounds completed in the current set.
 *
 * Filled and empty are told apart by *shape* — solid disc against ring
 * outline — not by a lighter tint of the same hue. Both states use the same
 * 3:1 colour, because making the empty ones faint enough to read as "not done"
 * is exactly what dropped them to 1.33:1 before.
 */
export function RoundDots({
  total,
  filled,
  color,
}: {
  total: number;
  filled: number;
  color: string;
}) {
  return (
    <div
      className="flex items-center gap-2"
      role="img"
      aria-label={`Round ${Math.min(filled + 1, total)} of ${total}`}
    >
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="h-2.5 w-2.5 rounded-full transition-colors"
          style={
            i < filled
              ? { backgroundColor: color }
              : { border: `1.5px solid ${color}` }
          }
        />
      ))}
    </div>
  );
}
