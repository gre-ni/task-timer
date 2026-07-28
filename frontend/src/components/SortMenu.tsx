import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import type { ProjectSort } from "../api/types";
import { CheckIcon, ChevronDown, SortIcon } from "./Icons";
import { menuContentClass, menuItemClass } from "./Menu";

// `short` is what the trigger shows on narrow screens. The label shortens —
// the value itself never disappears.
const OPTIONS: { key: ProjectSort; label: string; short: string }[] = [
  { key: "recent", label: "Recently added", short: "Recent" },
  { key: "alpha", label: "Alphabetical", short: "A–Z" },
  { key: "time_desc", label: "Most time", short: "Most" },
  { key: "time_asc", label: "Least time", short: "Least" },
  { key: "color", label: "By colour", short: "Colour" },
];

/**
 * Sorting is a single choice among five, so this is a radio group rather than
 * a list of commands — that is what makes the current value readable to a
 * screen reader instead of merely drawn with a tick.
 *
 * The trigger used to collapse to a bare ⇅ glyph below 640px, hiding the one
 * piece of state the control exists to report, exactly where screen context is
 * scarcest. It now always states its value.
 */
export function SortMenu({
  value,
  onChange,
}: {
  value: ProjectSort;
  onChange: (v: ProjectSort) => void;
}) {
  const current = OPTIONS.find((o) => o.key === value) ?? OPTIONS[0];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line-strong bg-surface pl-3 pr-2.5 h-10 text-sm hover:bg-ink/[0.02] transition-colors">
        <SortIcon width={16} height={16} className="text-muted" />
        <span className="sm:hidden">{current.short}</span>
        <span className="hidden sm:inline">{current.label}</span>
        <ChevronDown width={16} height={16} className="text-faint" />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className={`${menuContentClass} min-w-[13rem]`}
        >
          <DropdownMenu.RadioGroup
            value={value}
            onValueChange={(v) => onChange(v as ProjectSort)}
          >
            {OPTIONS.map((o) => (
              <DropdownMenu.RadioItem
                key={o.key}
                value={o.key}
                className={menuItemClass}
              >
                <span className="flex-1">{o.label}</span>
                <DropdownMenu.ItemIndicator>
                  <CheckIcon width={16} className="text-ink" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
