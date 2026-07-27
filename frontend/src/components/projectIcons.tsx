// Maps the backend's curated icon keys (constants.PROJECT_ICONS) onto Remix
// glyphs. The backend stores only the semantic key, so the glyph for a key can
// change here — or the whole icon library be swapped — without a migration.

import {
  RiBikeLine,
  RiBookOpenLine,
  RiBoxingLine,
  RiBriefcaseLine,
  RiCameraLine,
  RiChat3Line,
  RiCodeSSlashLine,
  RiFilmLine,
  RiFlaskLine,
  RiFolderLine,
  RiGamepadLine,
  RiGraduationCapLine,
  RiHeartLine,
  RiHomeLine,
  RiLandscapeLine,
  RiLightbulbLine,
  RiMicLine,
  RiMoneyDollarCircleLine,
  RiMusic2Line,
  RiPaletteLine,
  RiPenNibLine,
  RiPlantLine,
  RiPuzzleLine,
  RiQuillPenLine,
  RiRestaurantLine,
  RiRunLine,
  RiStarLine,
  RiTranslate2,
} from "@remixicon/react";

import { makeIcon, type Icon } from "./Icons";

export const DEFAULT_ICON_KEY = "folder";

export const PROJECT_ICONS: Record<string, Icon> = {
  folder: makeIcon(RiFolderLine, "FolderIcon"),
  quill: makeIcon(RiQuillPenLine, "QuillIcon"),
  book: makeIcon(RiBookOpenLine, "BookIcon"),
  code: makeIcon(RiCodeSSlashLine, "CodeIcon"),
  palette: makeIcon(RiPaletteLine, "PaletteIcon"),
  music: makeIcon(RiMusic2Line, "MusicIcon"),
  mic: makeIcon(RiMicLine, "MicIcon"),
  camera: makeIcon(RiCameraLine, "CameraIcon"),
  film: makeIcon(RiFilmLine, "FilmIcon"),
  outdoors: makeIcon(RiLandscapeLine, "OutdoorsIcon"),
  run: makeIcon(RiRunLine, "RunIcon"),
  bike: makeIcon(RiBikeLine, "BikeIcon"),
  fitness: makeIcon(RiBoxingLine, "FitnessIcon"),
  study: makeIcon(RiGraduationCapLine, "StudyIcon"),
  briefcase: makeIcon(RiBriefcaseLine, "BriefcaseIcon"),
  home: makeIcon(RiHomeLine, "HomeIcon"),
  plant: makeIcon(RiPlantLine, "PlantIcon"),
  cook: makeIcon(RiRestaurantLine, "CookIcon"),
  language: makeIcon(RiTranslate2, "LanguageIcon"),
  money: makeIcon(RiMoneyDollarCircleLine, "MoneyIcon"),
  chat: makeIcon(RiChat3Line, "ChatIcon"),
  heart: makeIcon(RiHeartLine, "HeartIcon"),
  star: makeIcon(RiStarLine, "StarIcon"),
  idea: makeIcon(RiLightbulbLine, "IdeaIcon"),
  flask: makeIcon(RiFlaskLine, "FlaskIcon"),
  game: makeIcon(RiGamepadLine, "GameIcon"),
  pen: makeIcon(RiPenNibLine, "PenIcon"),
  puzzle: makeIcon(RiPuzzleLine, "PuzzleIcon"),
};

/** Never throws: an unknown or missing key falls back to the default glyph. */
export function projectIcon(key: string | null | undefined): Icon {
  return (key && PROJECT_ICONS[key]) || PROJECT_ICONS[DEFAULT_ICON_KEY];
}
