import { swatch } from "../theme/palette";

export function ColorDot({
  color,
  size = 10,
}: {
  color: string;
  size?: number;
}) {
  const s = swatch(color);
  return (
    <span
      className="inline-block rounded-full shrink-0"
      style={{ width: size, height: size, backgroundColor: s.dot }}
    />
  );
}
