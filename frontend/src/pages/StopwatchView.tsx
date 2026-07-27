import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import { useProjects, useTimerAction } from "../api/hooks";
import type { Session } from "../api/types";
import { Chip } from "../components/Chip";
import { ChevronDown, PauseIcon, PlayIcon, StopIcon } from "../components/Icons";
import { useLiveElapsed } from "../hooks/useLiveElapsed";
import { swatch } from "../theme/palette";
import { formatElapsed } from "../utils/time";

export function StopwatchView({ session }: { session: Session }) {
  const navigate = useNavigate();
  const elapsed = useLiveElapsed(session);
  const action = useTimerAction();
  const { data: projects } = useProjects();

  const project = session.project_id
    ? projects?.find((p) => p.id === session.project_id)
    : null;
  const s = swatch(project?.color);
  const running = session.status === "running";

  async function togglePause() {
    await action.mutateAsync({
      id: session.id,
      action: running ? "pause" : "resume",
    });
  }

  async function stop() {
    await action.mutateAsync({ id: session.id, action: "stop" });
    navigate(project ? `/projects/${project.id}` : "/");
  }

  return (
    <div
      className="fixed inset-0 flex flex-col transition-colors duration-500"
      style={{ background: s.tint }}
    >
      {/* relative z-10 keeps these controls above the negatively-offset
          content below, which would otherwise swallow the clicks. */}
      <div className="relative z-10 flex items-center justify-between px-5 h-16">
        <button
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-1.5 text-ink/70 hover:text-ink text-sm rounded-full px-2 py-1"
          title="Minimise (keeps running)"
          aria-label="Minimise (keeps running)"
        >
          <ChevronDown width={20} height={20} /> Minimise
        </button>
        <span className="text-ink/70 text-[13px] uppercase tracking-wide">
          Stopwatch
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 -mt-10">
        <Chip
          color={project?.color ?? null}
          label={project?.name ?? "No project"}
        />

        <motion.div
          key={running ? "run" : "pause"}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          className="tnum font-light tracking-tight mt-8 mb-2 text-ink"
          style={{ fontSize: "clamp(4rem, 16vw, 9rem)", lineHeight: 1 }}
        >
          {formatElapsed(elapsed)}
        </motion.div>

        {!running && (
          <div className="text-ink/70 text-sm">Paused</div>
        )}

        <div className="flex items-center gap-5 mt-12">
          <button
            onClick={togglePause}
            disabled={action.isPending}
            className="h-16 w-16 rounded-full bg-surface shadow-lift flex items-center justify-center text-ink hover:scale-105 active:scale-95 transition-transform disabled:opacity-50"
            title={running ? "Pause" : "Resume"}
          >
            {running ? (
              <PauseIcon width={24} height={24} />
            ) : (
              <PlayIcon width={24} height={24} />
            )}
          </button>
          <button
            onClick={stop}
            disabled={action.isPending}
            className="h-16 px-7 rounded-full shadow-lift flex items-center gap-2.5 text-white hover:scale-[1.03] active:scale-95 transition-transform disabled:opacity-50"
            style={{ backgroundColor: s.text }}
            title="Finish & log"
            aria-label="Finish & log"
          >
            <StopIcon width={20} height={20} />
            <span className="font-medium">Finish &amp; log</span>
          </button>
        </div>
      </div>
    </div>
  );
}
