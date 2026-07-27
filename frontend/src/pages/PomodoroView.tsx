import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import { useActiveTimer, useProjects, useStartTimer, useTimerAction } from "../api/hooks";
import { Chip } from "../components/Chip";
import { ChevronDown, PauseIcon, PlayIcon, SkipIcon, StopIcon } from "../components/Icons";
import { useLiveElapsed } from "../hooks/useLiveElapsed";
import { usePomodoro } from "../store/pomodoro";
import { PALETTE, swatch } from "../theme/palette";
import { useTicker } from "../store/ticker";
import { formatCountdown } from "../utils/time";

const PHASE_LABEL = { work: "Focus", short: "Short break", long: "Long break" };

export function PomodoroView() {
  const navigate = useNavigate();
  const now = useTicker((s) => s.now);
  const pomo = usePomodoro();
  const { data: active } = useActiveTimer();
  const { data: projects } = useProjects();
  const start = useStartTimer();
  const action = useTimerAction();
  const busy = useRef(false);

  const isWork = pomo.phase === "work";
  const workSession =
    active && active.id === pomo.sessionId ? active : null;
  const workElapsed = useLiveElapsed(isWork ? workSession : null);

  const project = pomo.projectId
    ? projects?.find((p) => p.id === pomo.projectId)
    : null;

  // Remaining seconds in the current phase.
  let remaining: number;
  if (isWork) {
    remaining = pomo.config.work * 60 - workElapsed;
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

  async function togglePause() {
    if (isWork) {
      if (!pomo.sessionId) return;
      await action.mutateAsync({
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

  async function exit() {
    const st = usePomodoro.getState();
    if (isWork && st.sessionId) {
      await action.mutateAsync({ id: st.sessionId, action: "stop" });
    }
    st.reset();
    navigate(project ? `/projects/${project.id}` : "/");
  }

  const s = swatch(project?.color);
  const bg = isWork ? s.tint : PALETTE.sage.tint;
  const filledDots = pomo.phase === "long" ? pomo.config.rounds : pomo.completedWork % pomo.config.rounds;

  return (
    <div
      className="fixed inset-0 flex flex-col transition-colors duration-500"
      style={{ background: bg }}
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

        <div className="mt-6 text-ink/60 font-medium tracking-wide">
          {PHASE_LABEL[pomo.phase]}
        </div>

        <motion.div
          key={pomo.phase + (paused ? "-p" : "")}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          className="tnum font-light tracking-tight mt-2 mb-3 text-ink"
          style={{ fontSize: "clamp(4rem, 16vw, 9rem)", lineHeight: 1 }}
        >
          {formatCountdown(Math.max(0, remaining))}
        </motion.div>

        {/* round progress */}
        <div className="flex items-center gap-2">
          {Array.from({ length: pomo.config.rounds }).map((_, i) => (
            <span
              key={i}
              className="h-2 w-2 rounded-full transition-colors"
              style={{
                backgroundColor: i < filledDots ? s.dot : "rgba(31,28,25,0.14)",
              }}
            />
          ))}
        </div>

        {paused && <div className="text-ink/70 text-sm mt-4">Paused</div>}

        <div className="flex items-center gap-4 mt-10">
          <button
            onClick={togglePause}
            className="h-14 w-14 rounded-full bg-surface shadow-lift flex items-center justify-center text-ink hover:scale-105 active:scale-95 transition-transform"
            title={paused ? "Resume" : "Pause"}
          >
            {paused ? <PlayIcon width={22} height={22} /> : <PauseIcon width={22} height={22} />}
          </button>
          <button
            onClick={skip}
            className="h-14 w-14 rounded-full bg-surface shadow-lift flex items-center justify-center text-ink hover:scale-105 active:scale-95 transition-transform"
            title={isWork ? "Skip to break" : "Skip to focus"}
          >
            <SkipIcon width={20} height={20} />
          </button>
          <button
            onClick={exit}
            className="h-14 px-6 rounded-full shadow-lift flex items-center gap-2 text-white hover:scale-[1.03] active:scale-95 transition-transform"
            style={{ backgroundColor: s.text }}
            title="End session"
            aria-label="End session"
          >
            <StopIcon width={18} height={18} />
            <span className="font-medium">End</span>
          </button>
        </div>
      </div>
    </div>
  );
}
