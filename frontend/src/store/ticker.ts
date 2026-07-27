import { useEffect } from "react";
import { create } from "zustand";

interface TickerState {
  now: number;
  _started: boolean;
  start: () => void;
}

// A single shared 1-second heartbeat, so every live clock stays in sync
// without each component spinning up its own interval.
export const useTicker = create<TickerState>((set, get) => ({
  now: Date.now(),
  _started: false,
  start: () => {
    if (get()._started) return;
    set({ _started: true });
    setInterval(() => set({ now: Date.now() }), 1000);
  },
}));

export function useStartTicker() {
  const start = useTicker((s) => s.start);
  useEffect(() => {
    start();
  }, [start]);
}
