import { useNavigate } from "react-router-dom";

import { useActiveTimer, useProjects } from "../api/hooks";
import { useLiveElapsed } from "../hooks/useLiveElapsed";
import { usePomodoro } from "../store/pomodoro";
import { swatch } from "../theme/palette";
import { formatElapsed } from "../utils/time";
import { ClockIcon } from "./Icons";

export function RunningPill() {
  const navigate = useNavigate();
  const { data: active } = useActiveTimer();
  const pomodoroActive = usePomodoro((s) => s.active);
  const elapsed = useLiveElapsed(active ?? null);
  const { data: projects } = useProjects();

  if (!active && !pomodoroActive) return null;

  const project = active?.project_id
    ? projects?.find((p) => p.id === active.project_id)
    : null;
  const s = swatch(project?.color);
  const isPomodoro = active?.kind === "pomodoro" || pomodoroActive;

  return (
    <button
      onClick={() => navigate("/timer")}
      className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface pl-3 pr-4 h-10 shadow-soft hover:shadow-lift transition-shadow"
    >
      <span className="relative flex h-2.5 w-2.5">
        {active?.status === "running" && (
          <span
            className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
            style={{ backgroundColor: s.dot }}
          />
        )}
        <span
          className="relative inline-flex h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: s.dot }}
        />
      </span>
      <span className="text-sm font-medium max-w-[160px] truncate">
        {isPomodoro ? "Pomodoro" : project ? project.name : "No project"}
      </span>
      {active && (
        <span className="tnum text-sm text-muted flex items-center gap-1">
          <ClockIcon width={14} height={14} />
          {formatElapsed(elapsed)}
        </span>
      )}
    </button>
  );
}
