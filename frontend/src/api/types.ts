export type TimerKind = "stopwatch" | "pomodoro";
export type SessionStatus = "running" | "paused" | "completed";
export type ProjectSort = "recent" | "alpha" | "time_desc" | "time_asc" | "color";

export interface Project {
  id: number;
  name: string;
  color: string;
  icon: string;
  description: string | null;
  archived: boolean;
  created_at: string;
  total_seconds: number;
  session_count: number;
}

export interface Session {
  id: number;
  project_id: number | null;
  kind: TimerKind;
  status: SessionStatus;
  start_time: string;
  end_time: string | null;
  note: string | null;
  created_at: string;
  elapsed_seconds: number;
}

export interface Meta {
  palette: { key: string; label: string; hex: string }[];
  icons: { key: string; label: string }[];
  pomodoro_defaults: {
    work_minutes: number;
    short_break_minutes: number;
    long_break_minutes: number;
    rounds_before_long_break: number;
  };
  auth_required: boolean;
}

export interface DayBucket {
  date: string; // local calendar day, "YYYY-MM-DD"
  seconds: number;
}

export interface ProjectTotal {
  id: number | null;
  name: string;
  color: string;
  icon: string;
  seconds: number;
}

export interface Stats {
  days: DayBucket[]; // contiguous, oldest first
  week_seconds: number;
  month_seconds: number;
  total_seconds: number;
  current_streak: number;
  longest_streak: number;
  best_day_seconds: number;
  projects: ProjectTotal[];
}
