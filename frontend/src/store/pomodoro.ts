import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface PomodoroConfig {
  work: number; // minutes
  short: number;
  long: number;
  rounds: number; // works before a long break
}

export type Phase = "work" | "short" | "long";

interface PomodoroState {
  active: boolean;
  config: PomodoroConfig;
  projectId: number | null;
  phase: Phase;
  sessionId: number | null; // server session id during a work phase
  completedWork: number; // completed works since the last long break
  paused: boolean;
  breakEndsAt: number | null; // epoch ms while a break is running
  breakRemaining: number | null; // seconds while a break is paused
  /** Seconds granted to the *current* phase only, via "+1 min". Cleared on
   *  every phase change, so it never leaks into the configured length. */
  phaseBonusSeconds: number;

  begin: (config: PomodoroConfig, projectId: number | null) => void;
  addPhaseTime: (seconds: number) => void;
  setSession: (id: number | null) => void;
  startBreak: (phase: "short" | "long", seconds: number) => void;
  startWork: () => void;
  incCompleted: () => void;
  pauseBreak: (remaining: number) => void;
  resumeBreak: (endsAt: number) => void;
  setPaused: (paused: boolean) => void;
  reset: () => void;
}

const DEFAULT_CONFIG: PomodoroConfig = { work: 25, short: 5, long: 15, rounds: 4 };

export const usePomodoro = create<PomodoroState>()(
  persist(
    (set) => ({
      active: false,
      config: DEFAULT_CONFIG,
      projectId: null,
      phase: "work",
      sessionId: null,
      completedWork: 0,
      paused: false,
      breakEndsAt: null,
      breakRemaining: null,
      phaseBonusSeconds: 0,

      begin: (config, projectId) =>
        set({
          active: true,
          config,
          projectId,
          phase: "work",
          sessionId: null,
          completedWork: 0,
          paused: false,
          breakEndsAt: null,
          breakRemaining: null,
          phaseBonusSeconds: 0,
        }),
      addPhaseTime: (seconds) =>
        set((s) => ({ phaseBonusSeconds: s.phaseBonusSeconds + seconds })),
      setSession: (id) => set({ sessionId: id }),
      startBreak: (phase, seconds) =>
        set({
          phase,
          sessionId: null,
          paused: false,
          breakEndsAt: Date.now() + seconds * 1000,
          breakRemaining: null,
          phaseBonusSeconds: 0,
        }),
      startWork: () =>
        set({
          phase: "work",
          sessionId: null,
          paused: false,
          breakEndsAt: null,
          breakRemaining: null,
          phaseBonusSeconds: 0,
        }),
      incCompleted: () => set((s) => ({ completedWork: s.completedWork + 1 })),
      pauseBreak: (remaining) =>
        set({ paused: true, breakRemaining: remaining, breakEndsAt: null }),
      resumeBreak: (endsAt) =>
        set({ paused: false, breakEndsAt: endsAt, breakRemaining: null }),
      setPaused: (paused) => set({ paused }),
      reset: () =>
        set({
          active: false,
          projectId: null,
          phase: "work",
          sessionId: null,
          completedWork: 0,
          paused: false,
          breakEndsAt: null,
          breakRemaining: null,
          phaseBonusSeconds: 0,
        }),
    }),
    { name: "pomodoro-state" }
  )
);

export { DEFAULT_CONFIG as POMODORO_FALLBACK };
