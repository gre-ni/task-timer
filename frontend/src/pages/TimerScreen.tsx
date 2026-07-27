import { Navigate } from "react-router-dom";

import { useActiveTimer } from "../api/hooks";
import { usePomodoro } from "../store/pomodoro";
import { PomodoroView } from "./PomodoroView";
import { StopwatchView } from "./StopwatchView";

export function TimerScreen() {
  const { data: active, isLoading } = useActiveTimer();
  const pomodoroActive = usePomodoro((s) => s.active);

  if (pomodoroActive) return <PomodoroView />;

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center text-muted">
        Loading…
      </div>
    );
  }

  if (active && active.status !== "completed") {
    return <StopwatchView session={active} />;
  }

  return <Navigate to="/" replace />;
}
