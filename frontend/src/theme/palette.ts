// The limited pastel tag palette. Keys match the backend (constants.py).
// Each color has a saturated `dot`, a `soft` chip fill, a very light `tint`
// for full-screen timer backgrounds, and a readable `text` shade.
//
// `dot` values clear WCAG 1.4.11's 3:1 against both --canvas and their own
// `tint`. They carry project identity, so they are meaningful graphics, not
// decoration — the earlier pastels measured 1.6:1–2.3:1 and failed.

export type ColorKey =
  | "rose"
  | "peach"
  | "amber"
  | "sage"
  | "mint"
  | "sky"
  | "lilac"
  | "slate";

export interface Swatch {
  key: ColorKey;
  label: string;
  dot: string;
  soft: string;
  tint: string;
  text: string;
}

export const PALETTE: Record<ColorKey, Swatch> = {
  rose: { key: "rose", label: "Rose", dot: "#DA6483", soft: "#FCE7EC", tint: "#FBF1F4", text: "#9B4A5E" },
  peach: { key: "peach", label: "Peach", dot: "#DF6A1D", soft: "#FCEBDD", tint: "#FCF3EB", text: "#A85F35" },
  amber: { key: "amber", label: "Amber", dot: "#AC891E", soft: "#FAF1D2", tint: "#FBF6E4", text: "#8A6E22" },
  sage: { key: "sage", label: "Sage", dot: "#5E994D", soft: "#E7F2E2", tint: "#F0F6ED", text: "#4E7343" },
  mint: { key: "mint", label: "Mint", dot: "#419C84", soft: "#DEF3EE", tint: "#EDF8F4", text: "#37766A" },
  sky: { key: "sky", label: "Sky", dot: "#428FD1", soft: "#DEEDF9", tint: "#EDF4FB", text: "#35648C" },
  lilac: { key: "lilac", label: "Lilac", dot: "#927AD4", soft: "#ECE6F9", tint: "#F3EFFB", text: "#5E4A93" },
  slate: { key: "slate", label: "Slate", dot: "#818BA0", soft: "#E8EAEF", tint: "#F1F2F5", text: "#4C5567" },
};

export const PALETTE_LIST: Swatch[] = Object.values(PALETTE);

export function swatch(key: string | null | undefined): Swatch {
  if (key && key in PALETTE) return PALETTE[key as ColorKey];
  return PALETTE.sky;
}
