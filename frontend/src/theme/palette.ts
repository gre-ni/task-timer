// The limited pastel tag palette. Keys match the backend (constants.py).
// Each color has a saturated `dot`, a `soft` chip fill, a very light `tint`
// for full-screen timer backgrounds, and a readable `text` shade.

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
  rose: { key: "rose", label: "Rose", dot: "#E79AAE", soft: "#FCE7EC", tint: "#FBF1F4", text: "#9B4A5E" },
  peach: { key: "peach", label: "Peach", dot: "#EFAF85", soft: "#FCEBDD", tint: "#FCF3EB", text: "#A85F35" },
  amber: { key: "amber", label: "Amber", dot: "#E4C566", soft: "#FAF1D2", tint: "#FBF6E4", text: "#8A6E22" },
  sage: { key: "sage", label: "Sage", dot: "#A3CB98", soft: "#E7F2E2", tint: "#F0F6ED", text: "#4E7343" },
  mint: { key: "mint", label: "Mint", dot: "#89CEBC", soft: "#DEF3EE", tint: "#EDF8F4", text: "#37766A" },
  sky: { key: "sky", label: "Sky", dot: "#8CBBE3", soft: "#DEEDF9", tint: "#EDF4FB", text: "#35648C" },
  lilac: { key: "lilac", label: "Lilac", dot: "#B09FE0", soft: "#ECE6F9", tint: "#F3EFFB", text: "#5E4A93" },
  slate: { key: "slate", label: "Slate", dot: "#A4ABBA", soft: "#E8EAEF", tint: "#F1F2F5", text: "#4C5567" },
};

export const PALETTE_LIST: Swatch[] = Object.values(PALETTE);

export function swatch(key: string | null | undefined): Swatch {
  if (key && key in PALETTE) return PALETTE[key as ColorKey];
  return PALETTE.sky;
}
