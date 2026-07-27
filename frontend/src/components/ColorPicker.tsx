import { PALETTE_LIST } from "../theme/palette";

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {PALETTE_LIST.map((s) => {
        const selected = s.key === value;
        return (
          <button
            key={s.key}
            type="button"
            title={s.label}
            onClick={() => onChange(s.key)}
            className={`h-8 w-8 rounded-full transition-transform ${
              selected ? "ring-2 ring-offset-2 ring-ink/40 scale-105" : "hover:scale-105"
            }`}
            style={{ backgroundColor: s.dot }}
          />
        );
      })}
    </div>
  );
}
