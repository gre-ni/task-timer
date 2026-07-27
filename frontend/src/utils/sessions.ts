import type { Session } from "../api/types";
import { dayKey } from "./time";

export interface DayGroup {
  /** Local calendar-day key, e.g. "2026-07-27". */
  key: string;
  /** Start time of the group's newest session, for labelling the day. */
  iso: string;
  sessions: Session[];
  totalSeconds: number;
}

/**
 * Bucket sessions into local calendar days, newest day first.
 *
 * Input order is preserved within each day, so the API's newest-first
 * ordering carries through.
 */
export function groupSessionsByDay(sessions: Session[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();

  for (const session of sessions) {
    const key = dayKey(session.start_time);
    const group = groups.get(key);
    if (group) {
      group.sessions.push(session);
      group.totalSeconds += session.elapsed_seconds;
    } else {
      groups.set(key, {
        key,
        iso: session.start_time,
        sessions: [session],
        totalSeconds: session.elapsed_seconds,
      });
    }
  }

  return [...groups.values()].sort((a, b) => (a.key < b.key ? 1 : -1));
}
