function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/**
 * Big stopwatch display: "MM:SS", or "H:MM:SS" past the hour.
 *
 * Minutes are padded so the width holds steady as the clock runs — unpadded,
 * it gained a character at ten minutes and, with tnum on, visibly shoved the
 * centred layout sideways mid-session. The countdown pads the same way, so the
 * two modes read alike at the same magnitude.
 *
 * The audit asked for a full "00:04:32" in both. That removes the one
 * remaining reflow, at the hour mark, but costs a permanent leading "00:" on
 * every 25-minute pomodoro — a constant price for a once-an-hour problem.
 */
export function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Countdown clock for Pomodoro: always "MM:SS". */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Compact human total for project rows: "12h 30m", "45m", "0h". */
export function formatTotal(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  if (hours === 0 && minutes === 0) return s > 0 ? "<1m" : "0h";
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Session duration label: "1h 5m", "12m", "34s".
 *
 * One grammar with formatTotal — unpadded, unit-suffixed, at most two units.
 * A project total used to read "1h 5m" while a session directly beneath it
 * read "1h 05m": the same unit, on the same screen, in two grammars.
 */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes > 0) return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  return `${seconds}s`;
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Clock time alone: "3:24 PM". Used where the day is already a heading. */
export function formatTimeOfDay(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function localDayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Stable key for bucketing sessions into calendar days, in local time. */
export function dayKey(iso: string): string {
  return localDayKey(new Date(iso));
}

/** Day heading: "Today", "Yesterday", else "Mon, 27 Jul" (+ year if not this one). */
export function formatDayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const key = localDayKey(d);

  if (key === localDayKey(now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === localDayKey(yesterday)) return "Yesterday";

  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}
