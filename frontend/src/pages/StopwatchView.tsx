import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  useDeleteSession,
  useDiscardTimer,
  useProjects,
  useTimerAction,
} from "../api/hooks";
import type { Session } from "../api/types";
import { Chip } from "../components/Chip";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ChevronDown, PauseIcon, PlayIcon, StopIcon } from "../components/Icons";
import { toast } from "../components/Toast";
import { useLiveElapsed } from "../hooks/useLiveElapsed";
import { useShortcuts } from "../hooks/useShortcuts";
import { swatch } from "../theme/palette";
import { formatDuration, formatElapsed, formatTimeOfDay } from "../utils/time";

/** Below this, a discard can't lose anything worth confirming. */
const CONFIRM_DISCARD_SECONDS = 60;

export function StopwatchView({ session }: { session: Session }) {
  const navigate = useNavigate();
  const elapsed = useLiveElapsed(session);
  const action = useTimerAction();
  const discard = useDiscardTimer();
  const removeLogged = useDeleteSession();
  const { data: projects } = useProjects();
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const project = session.project_id
    ? projects?.find((p) => p.id === session.project_id)
    : null;
  const s = swatch(project?.color);
  const running = session.status === "running";
  const leaveTo = project ? `/projects/${project.id}` : "/";

  function togglePause() {
    // Not awaited and not disabled: the cache update in onMutate has already
    // flipped the icon and frozen the clock.
    action.mutate({ id: session.id, action: running ? "pause" : "resume" });
  }

  async function stop() {
    let logged: Session;
    try {
      logged = await action.mutateAsync({ id: session.id, action: "stop" });
    } catch {
      return; // reported by the mutation cache; stay on the timer
    }
    navigate(leaveTo);
    // Undoing a log means removing what was just written, not writing more.
    toast({
      title: `${formatDuration(logged.elapsed_seconds)} logged${
        project ? ` to ${project.name}` : ""
      }`,
      action: {
        label: "Undo",
        onClick: () => removeLogged.mutate(logged.id),
      },
    });
  }

  function doDiscard() {
    discard.mutate(session.id, {
      onSuccess: () => {
        setConfirmDiscard(false);
        navigate(leaveTo);
        toast({ title: "Timer discarded — nothing was logged" });
      },
    });
  }

  // Space and Escape only mean something while a timer is on screen, so they
  // are bound here rather than globally.
  useShortcuts(
    useMemo(
      () => [
        { key: " ", run: togglePause },
        { key: "Escape", run: () => navigate("/") },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [running, session.id]
    )
  );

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

        {/* A stopwatch has no end, so a progress bar would be meaningless.
            Saying when it started is the cheap honest answer to "is this
            actually running, and since when?" */}
        <div className="text-ink/70 text-sm tnum" aria-live="polite">
          {running ? (
            <>Started {formatTimeOfDay(session.start_time)}</>
          ) : (
            <>Paused · started {formatTimeOfDay(session.start_time)}</>
          )}
        </div>

        <div className="flex items-center gap-5 mt-12">
          <button
            onClick={togglePause}
            className="h-16 w-16 rounded-full bg-surface shadow-lift flex items-center justify-center text-ink hover:scale-105 active:scale-95 transition-transform"
            title={running ? "Pause" : "Resume"}
            aria-label={running ? "Pause" : "Resume"}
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
            className="h-16 px-7 rounded-full shadow-lift flex items-center gap-2.5 bg-primary text-primary-fg hover:scale-[1.03] active:scale-95 transition-transform disabled:opacity-50"
            title="Finish & log"
            aria-label="Finish & log"
          >
            <StopIcon width={20} height={20} />
            <span className="font-medium">Finish &amp; log</span>
          </button>
        </div>

        {/* Deliberately not a button. Opal and Toggl both rank the escape
            hatch below the committing pair as plain text, so it is reachable
            without ever competing with Finish. */}
        <button
          onClick={() =>
            elapsed >= CONFIRM_DISCARD_SECONDS
              ? setConfirmDiscard(true)
              : doDiscard()
          }
          className="mt-8 text-sm text-danger hover:underline rounded px-2 py-1"
        >
          Discard without logging
        </button>
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard this timer?"
        description={
          <>
            <strong className="text-ink font-semibold tnum">
              {formatDuration(elapsed)}
            </strong>{" "}
            will be thrown away rather than logged. This cannot be undone.
          </>
        }
        confirmLabel="Discard"
        tone="danger"
        busy={discard.isPending}
        onConfirm={doDiscard}
      />
    </div>
  );
}
