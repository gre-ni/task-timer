import { swatch } from "../theme/palette";

export function Chip({
  color,
  label,
}: {
  color: string | null;
  label: string;
}) {
  if (!color) {
    return (
      <span
        title={label}
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium text-muted bg-ink/[0.04]"
      >
        {label}
      </span>
    );
  }
  const s = swatch(color);
  return (
    <span
      title={label}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium"
      style={{ backgroundColor: s.soft, color: s.text }}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: s.dot }}
      />
      {label}
    </span>
  );
}
