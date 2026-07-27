import { Navigate } from "react-router-dom";

import { useActiveTimer } from "../api/hooks";
import { usePomodoro } from "../store/pomodoro";
import { PomodoroView } from "./PomodoroView";
import { StopwatchView } from "./StopwatchView";

export function TimerScreen() {
  const { data: active, isLoading } = useActiveTimer();
  const pomodoroActive = usePomodoro((s) => s.active);

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center text-muted">
        Loading…
      </div>
    );
  }

  // Server state decides which view to show, so a stale client store can never
  // render a stopwatch face over a live pomodoro (or the reverse).
  if (active && active.status !== "completed") {
    return active.kind === "pomodoro" ? (
      <PomodoroView />
    ) : (
      <StopwatchView session={active} />
    );
  }

  // Breaks have no server session — between work phases the store is the only
  // record that a pomodoro is still in progress.
  if (pomodoroActive) return <PomodoroView />;

  return <Navigate to="/" replace />;
}
