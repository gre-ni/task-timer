import { useEffect } from "react";

import { useActiveTimer, useProjects } from "../api/hooks";
import { formatElapsed } from "../utils/time";
import { useLiveElapsed } from "./useLiveElapsed";

const BASE_TITLE = "Hours — a gentle time tracker";

/**
 * Mirror the running timer into the tab title.
 *
 * A timer you started is otherwise invisible the moment you switch tabs, which
 * is exactly when it is easiest to forget it is running.
 */
export function useTimerTitle(): void {
  const { data: active } = useActiveTimer();
  const { data: projects } = useProjects({ sort: "recent" });
  const elapsed = useLiveElapsed(active);

  useEffect(() => {
    if (!active || active.status === "completed") {
      document.title = BASE_TITLE;
      return;
    }

    const project = projects?.find((p) => p.id === active.project_id);
    const label = project ? ` · ${project.name}` : "";
    const clock = formatElapsed(elapsed);

    document.title =
      active.status === "paused"
        ? `⏸ ${clock}${label} — Hours`
        : `${clock}${label} — Hours`;
  }, [active, projects, elapsed]);

  // Leaving a stale clock in the title after unmount would be worse than none.
  useEffect(() => () => void (document.title = BASE_TITLE), []);
}
