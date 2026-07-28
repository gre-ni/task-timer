// Chart parameters for the app's design system.
//
// Sequential only: every chart here encodes magnitude (how much time), never
// identity. Project colour stays where the colour rule put it — on the mark
// beside a name — so a bar's fill never re-encodes what its length already says.
//
// The ramp is one warm hue at monotone lightness steps. Each *data* level
// clears 3:1 against the white chart surface (WCAG 1.4.11); `empty` is
// deliberately below that, because it means "no data", not a small value.

/** Light → dark. Index 0 is the no-data state. */
export const HEAT_RAMP = [
  "#EEEDEC", // empty   1.17:1 — no data
  "#A88F77", // level 1 3.06:1
  "#897058", // level 2 4.64:1
  "#685542", // level 3 7.08:1
  "#463A2D", // level 4 11.03:1
] as const;

/** Single hue for magnitude bars; matches the ramp's mid-dark step. */
export const BAR_FILL = HEAT_RAMP[3];

/** Recessive hairline for axes and baselines. */
export const AXIS_COLOR = "var(--line)";

/**
 * Bucket a value onto the ramp.
 *
 * Thresholds are fractions of the busiest day rather than fixed durations, so
 * the grid stays legible whether someone logs twenty minutes a day or six
 * hours. Any non-zero value gets at least level 1 — effort counted at all is
 * the product's whole point, so it must never render as "nothing".
 */
export function heatLevel(seconds: number, max: number): number {
  if (seconds <= 0) return 0;
  if (max <= 0) return 1;
  const share = seconds / max;
  if (share <= 0.25) return 1;
  if (share <= 0.5) return 2;
  if (share <= 0.75) return 3;
  return 4;
}
