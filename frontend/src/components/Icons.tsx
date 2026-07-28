// Icons come from Remix Icon (https://remixicon.com), via @remixicon/react.
// This module is the single mapping point: the rest of the app imports these
// semantic names, so swapping an underlying glyph never touches call sites.
//
// Remix components only declare `color`/`size`/`className` in their types,
// but they spread unknown props onto the <svg> after their own width/height.
// makeIcon re-exposes that as a plain SVG-prop surface (defaulting to 20px,
// the size the hand-rolled set used) so call sites can pass width/height/
// style/className as usual.

import type { ComponentType, SVGProps } from "react";
import {
  RiAddLine,
  RiArrowDownSLine,
  RiArrowGoBackLine,
  RiArrowLeftSLine,
  RiArrowUpDownLine,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiErrorWarningLine,
  RiFolderLine,
  RiHistoryLine,
  RiKeyboardBoxLine,
  RiMoreFill,
  RiPauseFill,
  RiPencilLine,
  RiPlayFill,
  RiSearchLine,
  RiSkipForwardFill,
  RiStopFill,
  RiTimeLine,
  RiTimerFlashLine,
  RiTimerLine,
} from "@remixicon/react";

export type IconProps = SVGProps<SVGSVGElement>;
export type Icon = (props: IconProps) => JSX.Element;

// Icons are decorative by default: every one of them sits next to, or inside a
// control that carries, its own accessible name, so announcing the <svg> node
// as well only produces a duplicate. Pass aria-hidden={false} to opt out.
export function makeIcon(remixIcon: unknown, displayName: string) {
  const Base = remixIcon as ComponentType<IconProps>;
  const Icon = ({ width = 20, height, ...rest }: IconProps) => (
    <Base
      width={width}
      height={height ?? width}
      aria-hidden
      focusable="false"
      {...rest}
    />
  );
  Icon.displayName = displayName;
  return Icon;
}

export const PlayIcon = makeIcon(RiPlayFill, "PlayIcon");
export const PauseIcon = makeIcon(RiPauseFill, "PauseIcon");
export const StopIcon = makeIcon(RiStopFill, "StopIcon");
export const SkipIcon = makeIcon(RiSkipForwardFill, "SkipIcon");
export const PlusIcon = makeIcon(RiAddLine, "PlusIcon");
export const SearchIcon = makeIcon(RiSearchLine, "SearchIcon");
export const BackIcon = makeIcon(RiArrowLeftSLine, "BackIcon");
export const TrashIcon = makeIcon(RiDeleteBinLine, "TrashIcon");
export const EditIcon = makeIcon(RiPencilLine, "EditIcon");
export const ClockIcon = makeIcon(RiTimeLine, "ClockIcon");
export const SortIcon = makeIcon(RiArrowUpDownLine, "SortIcon");
export const ChevronDown = makeIcon(RiArrowDownSLine, "ChevronDown");
export const CheckIcon = makeIcon(RiCheckLine, "CheckIcon");
export const CloseIcon = makeIcon(RiCloseLine, "CloseIcon");
export const AlertIcon = makeIcon(RiErrorWarningLine, "AlertIcon");
export const UndoIcon = makeIcon(RiArrowGoBackLine, "UndoIcon");
export const MoreIcon = makeIcon(RiMoreFill, "MoreIcon");
export const KeyboardIcon = makeIcon(RiKeyboardBoxLine, "KeyboardIcon");

// Timer modes — the two must be drawn from the same set, at the same weight.
// The pomodoro used to be a 🍅 emoji: OS-dependent, full-colour, and the only
// emoji in the product.
export const StopwatchIcon = makeIcon(RiTimerLine, "StopwatchIcon");
export const PomodoroIcon = makeIcon(RiTimerFlashLine, "PomodoroIcon");

// Project card metadata
export const SessionsIcon = makeIcon(RiHistoryLine, "SessionsIcon");
export const ProjectIcon = makeIcon(RiFolderLine, "ProjectIcon");
