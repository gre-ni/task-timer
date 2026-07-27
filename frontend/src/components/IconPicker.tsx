import { useMeta } from "../api/hooks";
import { swatch } from "../theme/palette";
import { projectIcon } from "./projectIcons";

/** Grid of the curated project icons, tinted with the project's colour. */
export function IconPicker({
  value,
  color,
  onChange,
}: {
  value: string;
  color: string;
  onChange: (key: string) => void;
}) {
  const { data: meta } = useMeta();
  const s = swatch(color);
  const icons = meta?.icons ?? [];

  return (
    <div className="grid grid-cols-7 gap-1.5 max-h-[168px] overflow-y-auto pr-1">
      {icons.map(({ key, label }) => {
        const Glyph = projectIcon(key);
        const selected = key === value;
        return (
          <button
            key={key}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={selected}
            onClick={() => onChange(key)}
            className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
              selected
                ? "ring-2 ring-ink/30"
                : "hover:bg-ink/5 border border-transparent"
            }`}
            style={selected ? { backgroundColor: s.soft } : undefined}
          >
            <Glyph
              width={18}
              height={18}
              style={{ color: selected ? s.text : undefined }}
              className={selected ? undefined : "text-muted"}
            />
          </button>
        );
      })}
    </div>
  );
}
