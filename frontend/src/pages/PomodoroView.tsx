import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  useActiveTimer,
  useDiscardTimer,
  useProjects,
  useStartTimer,
  useTimerAction,
} from "../api/hooks";
import { Chip } from "../components/Chip";
import { ConfirmDialog } from "../components/ConfirmDialog";
import {
  ChevronDown,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  SkipIcon,
  StopIcon,
} from "../components/Icons";
import { RoundDots, TimerRing } from "../components/TimerRing";
import { toast } from "../components/Toast";
import { useLiveElapsed } from "../hooks/useLiveElapsed";
import { useShortcuts } from "../hooks/useShortcuts";
import { usePomodoro } from "../store/pomodoro";
import { PALETTE, swatch } from "../theme/palette";
import { useTicker } from "../store/ticker";
import { formatCountdown, formatDuration } from "../utils/time";

const PHASE_LABEL = { work: "Focus", short: "Short break", long: "Long break" };

/** Below this, ending mid-phase can't lose anything worth confirming. */
const CONFIRM_END_SECONDS = 60;

/** Clock time a phase will finish, given seconds remaining from now. */
function endsAt(remaining: number): string {
  return new Date(Date.now() + Math.max(0, remaining) * 1000).toLocaleTimeString(
    undefined,
    { hour: "numeric", minute: "2-digit" }
  );
}

export function PomodoroView() {
  const navigate = useNavigate();
  const now = useTicker((s) => s.now);
  const pomo = usePomodoro();
  const { data: active } = useActiveTimer();
  const { data: projects } = useProjects();
  const start = useStartTimer();
  const action = useTimerAction();
  const discard = useDiscardTimer();
  const busy = useRef(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isWork = pomo.phase === "work";
  const workSession = active && active.id === pomo.sessionId ? active : null;
  const workElapsed = useLiveElapsed(isWork ? workSession : null);

  const project = pomo.projectId
    ? projects?.find((p) => p.id === pomo.projectId)
    : null;

  const phaseSeconds =
    (isWork
      ? pomo.config.work
      : pomo.phase === "long"
        ? pomo.config.long
        : pomo.config.short) *
      60 +
    (pomo.phaseBonusSeconds ?? 0);

  // Remaining seconds in the current phase.
  let remaining: number;
  if (isWork) {
    remaining = phaseSeconds - workElapsed;
  } else if (pomo.paused) {
    remaining = pomo.breakRemaining ?? 0;
  } else {
    remaining = Math.round(((pomo.breakEndsAt ?? now) - now) / 1000);
  }

  const workPaused = isWork && workSession?.status === "paused";
  const paused = isWork ? workPaused : pomo.paused;

  async function advanceFromWork() {
    const st = usePomodoro.getState();
    busy.current = true;
    try {
      if (st.sessionId) {
        await action.mutateAsync({ id: st.sessionId, action: "stop" });
      }
      const newCount = st.completedWork + 1;
      st.incCompleted();
      const isLong = newCount % st.config.rounds === 0;
      const secs = (isLong ? st.config.long : st.config.short) * 60;
      st.startBreak(isLong ? "long" : "short", secs);
    } finally {
      busy.current = false;
    }
  }

  async function advanceFromBreak() {
    const st = usePomodoro.getState();
    busy.current = true;
    try {
      st.startWork();
      const session = await start.mutateAsync({
        project_id: st.projectId,
        kind: "pomodoro",
      });
      st.setSession(session.id);
    } finally {
      busy.current = false;
    }
  }

  // Auto-advance when a phase's time runs out.
  useEffect(() => {
    if (busy.current) return;
    if (isWork) {
      if (workSession && remaining <= 0) void advanceFromWork();
    } else if (!pomo.paused && remaining <= 0) {
      void advanceFromBreak();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, remaining, isWork, workSession?.id, pomo.paused]);

  function togglePause() {
    if (isWork) {
      if (!pomo.sessionId) return;
      action.mutate({
        id: pomo.sessionId,
        action: workPaused ? "resume" : "pause",
      });
    } else if (pomo.paused) {
      pomo.resumeBreak(Date.now() + (pomo.breakRemaining ?? 0) * 1000);
    } else {
      pomo.pauseBreak(Math.max(0, remaining));
    }
  }

  function skip() {
    if (busy.current) return;
    if (isWork) void advanceFromWork();
    else void advanceFromBreak();
  }

  /**
   * Push the current phase out by a minute — the "just let me finish this
   * thought" case. It extends this phase only; the configured length is left
   * alone so the next round isn't quietly lengthened too.
   */
  function addMinute() {
    pomo.addPhaseTime(60);
    if (!isWork) {
      if (pomo.paused) pomo.pauseBreak((pomo.breakRemaining ?? 0) + 60);
      else pomo.resumeBreak((pomo.breakEndsAt ?? Date.now()) + 60_000);
    }
  }

  async function end() {
    const st = usePomodoro.getState();
    const logged = isWork ? workElapsed : 0;
    if (isWork && st.sessionId) {
      try {
        await action.mutateAsync({ id: st.sessionId, action: "stop" });
      } catch {
        return; // reported by the mutation cache
      }
    }
    st.reset();
    setConfirmEnd(false);
    navigate(project ? `/projects/${project.id}` : "/");
    if (logged > 0) {
      toast({ title: `${formatDuration(logged)} logged${project ? ` to ${project.name}` : ""}` });
    }
  }

  function doDiscard() {
    const st = usePomodoro.getState();
    const finish = () => {
      st.reset();
      setConfirmDiscard(false);
      navigate(project ? `/projects/${project.id}` : "/");
      toast({ title: "Session discarded — nothing was logged" });
    };
    if (isWork && st.sessionId) discard.mutate(st.sessionId, { onSuccess: finish });
    else finish();
  }

  // Each phase carries its own swatch, so the ring and dots keep their 3:1
  // against whichever tint is behind them.
  const s = isWork ? swatch(project?.color) : PALETTE.sage;
  const filledDots =
    pomo.phase === "long" ? pomo.config.rounds : pomo.completedWork % pomo.config.rounds;
  const fraction = phaseSeconds > 0 ? Math.max(0, remaining) / phaseSeconds : 0;

  useShortcuts(
    useMemo(
      () => [
        { key: " ", run: togglePause },
        { key: "Escape", run: () => navigate("/") },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [isWork, paused, pomo.sessionId]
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
          Pomodoro
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 -mt-10">
        <Chip
          color={project?.color ?? null}
          label={project?.name ?? "No project"}
        />

        <TimerRing fraction={fraction} color={s.dot} size={300} stroke={6}>
          <div className="flex flex-col items-center">
            <div className="text-ink/60 font-medium tracking-wide">
              {PHASE_LABEL[pomo.phase]}
            </div>
            <motion.div
              key={pomo.phase + (paused ? "-p" : "")}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 1 }}
              className="tnum font-light tracking-tight text-ink"
              style={{ fontSize: "clamp(3rem, 11vw, 5rem)", lineHeight: 1.1 }}
            >
              {formatCountdown(Math.max(0, remaining))}
            </motion.div>
            {/* "When will I be done?" is the question a glance is actually
                asking, and it answers it without needing the ring. */}
            <div className="text-ink/60 text-[13px] tnum">
              {paused ? "Paused" : `until ${endsAt(remaining)}`}
            </div>
          </div>
        </TimerRing>

        <div className="mt-5">
          <RoundDots
            total={pomo.config.rounds}
            filled={filledDots}
            color={s.dot}
          />
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={addMinute}
            className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-surface/80 text-ink text-[13px] font-medium shadow-soft hover:bg-surface transition-colors"
          >
            <PlusIcon width={15} height={15} /> 1 min
          </button>
          <button
            onClick={skip}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface/80 text-ink text-[13px] font-medium shadow-soft hover:bg-surface transition-colors"
          >
            <SkipIcon width={15} height={15} />
            {isWork ? "Skip to break" : "Skip to focus"}
          </button>
        </div>

        <div className="flex items-center gap-4 mt-8">
          <button
            onClick={togglePause}
            className="h-16 w-16 rounded-full bg-surface shadow-lift flex items-center justify-center text-ink hover:scale-105 active:scale-95 transition-transform"
            title={paused ? "Resume" : "Pause"}
            aria-label={paused ? "Resume" : "Pause"}
          >
            {paused ? (
              <PlayIcon width={24} height={24} />
            ) : (
              <PauseIcon width={24} height={24} />
            )}
          </button>
          <button
            onClick={() =>
              isWork && workElapsed >= CONFIRM_END_SECONDS
                ? setConfirmEnd(true)
                : void end()
            }
            className="h-16 px-7 rounded-full shadow-lift flex items-center gap-2.5 bg-primary text-primary-fg hover:scale-[1.03] active:scale-95 transition-transform"
            title="End session"
            aria-label="End session"
          >
            <StopIcon width={20} height={20} />
            <span className="font-medium">End</span>
          </button>
        </div>

        <button
          onClick={() =>
            isWork && workElapsed >= CONFIRM_END_SECONDS
              ? setConfirmDiscard(true)
              : doDiscard()
          }
          className="mt-8 text-sm text-danger hover:underline rounded px-2 py-1"
        >
          Discard without logging
        </button>
      </div>

      {/* End used to stop and log a partial focus block with no warning and no
          indication that it had. Now it says what it is about to write. */}
      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title="End this session?"
        description={
          <>
            The current{" "}
            <strong className="text-ink font-semibold tnum">
              {formatDuration(workElapsed)}
            </strong>{" "}
            of focus will be logged
            {project ? ` to ${project.name}` : ""}.
          </>
        }
        confirmLabel="End & log"
        busy={action.isPending}
        onConfirm={() => void end()}
      />

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard this session?"
        description={
          <>
            <strong className="text-ink font-semibold tnum">
              {formatDuration(workElapsed)}
            </strong>{" "}
            of focus will be thrown away rather than logged. This cannot be
            undone.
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
