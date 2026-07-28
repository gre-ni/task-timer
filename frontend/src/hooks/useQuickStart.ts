import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { useStartTimer } from "../api/hooks";
import { useLastProject } from "../store/lastProject";
import { usePomodoro } from "../store/pomodoro";

/**
 * Start a stopwatch on a project in one click, from anywhere.
 *
 * The deliberate path (/start) still exists for choosing pomodoro or starting
 * without a project; this is the common case, which shouldn't cost a
 * navigation and two decisions.
 */
export function useQuickStart() {
  const navigate = useNavigate();
  const start = useStartTimer();
  const resetPomodoro = usePomodoro((s) => s.reset);
  const setLast = useLastProject((s) => s.setLast);

  const quickStart = useCallback(
    async (projectId: number | null) => {
      // Starting a stopwatch ends any pomodoro the store still believes in,
      // otherwise TimerScreen's break fallback would show the wrong view.
      resetPomodoro();
      try {
        await start.mutateAsync({ project_id: projectId, kind: "stopwatch" });
      } catch {
        // Reported by the mutation cache. Staying put is the right outcome —
        // navigating to /timer with no running timer would show an empty screen.
        return;
      }
      setLast(projectId);
      navigate("/timer");
    },
    [navigate, resetPomodoro, setLast, start]
  );

  return { quickStart, isStarting: start.isPending };
}
