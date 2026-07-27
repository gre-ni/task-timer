import { useEffect, useRef, useState } from "react";

import type { ProjectSort } from "../api/types";
import { CheckIcon, ChevronDown, SortIcon } from "./Icons";

const OPTIONS: { key: ProjectSort; label: string }[] = [
  { key: "recent", label: "Recently added" },
  { key: "alpha", label: "Alphabetical" },
  { key: "time_desc", label: "Most time" },
  { key: "time_asc", label: "Least time" },
  { key: "color", label: "By colour" },
];

export function SortMenu({
  value,
  onChange,
}: {
  value: ProjectSort;
  onChange: (v: ProjectSort) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const current = OPTIONS.find((o) => o.key === value) ?? OPTIONS[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface pl-3 pr-2.5 h-10 text-sm hover:bg-ink/[0.02] transition-colors"
      >
        <SortIcon width={16} height={16} className="text-muted" />
        <span className="hidden sm:inline">{current.label}</span>
        <ChevronDown width={16} height={16} className="text-faint" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-52 rounded-xl border border-line bg-surface shadow-lift p-1.5 z-20 animate-fade-in">
          {OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => {
                onChange(o.key);
                setOpen(false);
              }}
              className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-ink/[0.04] transition-colors"
            >
              {o.label}
              {o.key === value && (
                <CheckIcon width={16} height={16} className="text-ink" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
