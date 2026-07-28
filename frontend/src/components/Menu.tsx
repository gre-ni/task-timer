import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";

import { CheckIcon } from "./Icons";

/**
 * The app's one dropdown, on Radix.
 *
 * Hand-rolling this is where accessibility quietly disappears: the version
 * this replaces was a div of buttons with no aria-expanded, no roles, no
 * arrow-key navigation, no type-ahead, no focus move on open or restore on
 * close, and no Escape. A screen reader heard "button" and, on activation,
 * nothing changed in the accessibility tree.
 */
export const menuContentClass =
  "z-50 min-w-[11rem] rounded-xl border border-line bg-surface p-1 shadow-lift data-[state=open]:animate-toast-in";

export const menuItemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 h-9 text-sm cursor-pointer select-none outline-none " +
  "text-ink data-[highlighted]:bg-ink/5";

export function Menu({
  trigger,
  children,
  align = "end",
  label,
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: "start" | "end";
  label?: string;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild aria-label={label}>
        {trigger}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={6}
          className={menuContentClass}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({
  children,
  onSelect,
  tone = "default",
  icon,
  selected,
}: {
  children: ReactNode;
  onSelect: () => void;
  tone?: "default" | "danger";
  icon?: ReactNode;
  /** Set on items in a chosen-one group so the current value is readable. */
  selected?: boolean;
}) {
  const className =
    tone === "danger"
      ? menuItemClass.replace(
          "text-ink data-[highlighted]:bg-ink/5",
          "text-danger data-[highlighted]:bg-danger/10"
        )
      : menuItemClass;

  return (
    <DropdownMenu.Item onSelect={onSelect} className={className}>
      {icon}
      <span className="flex-1 truncate">{children}</span>
      {selected !== undefined && (
        <CheckIcon
          width={16}
          className={selected ? "text-ink" : "invisible"}
        />
      )}
    </DropdownMenu.Item>
  );
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className="my-1 h-px bg-line" />;
}
