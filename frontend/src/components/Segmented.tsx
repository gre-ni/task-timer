import { useRef } from "react";
import type { ReactNode } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

/**
 * Two or more peer choices, drawn and behaving as peers.
 *
 * This replaces a pair of cards that were only nominally equal: one was itself
 * a button and the other was a div containing one, one carried a colour tint
 * and the other didn't, one used the app's icon set and the other an emoji,
 * and CSS Grid stretched the shorter to match the taller and left a void. The
 * Law of Similarity says peers must look and behave alike, or the user infers
 * a hierarchy that isn't there.
 *
 * Radio semantics, not a row of buttons: it is one choice among several, so
 * arrow keys move within a single tab stop and the state lives in aria-checked.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const delta =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1
      : 0;
    if (!delta) return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + delta + options.length) % options.length];
    onChange(next.value);
    ref.current
      ?.querySelector<HTMLElement>(`[data-value="${next.value}"]`)
      ?.focus();
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="inline-flex w-full rounded-full border border-line-strong bg-surface p-1"
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            data-value={o.value}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-full text-sm font-medium transition-colors ${
              selected
                ? "bg-primary text-primary-fg"
                : "text-muted hover:text-ink"
            }`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
