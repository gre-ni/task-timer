import { useEffect, useRef } from "react";

import type { Session } from "../api/types";
import { useTicker } from "../store/ticker";

interface Anchor {
  base: number; // elapsed_seconds reported by the server
  at: number; // client time (ms) when we received it
  running: boolean;
}

/**
 * Live elapsed seconds for a session. We anchor on the value + moment the
 * server response arrived (clock-safe) and count up locally while running.
 */
export function useLiveElapsed(session: Session | null | undefined): number {
  const now = useTicker((s) => s.now);
  const anchor = useRef<Anchor | null>(null);

  const key = session
    ? `${session.id}:${session.status}:${session.elapsed_seconds}`
    : "none";

  useEffect(() => {
    if (!session) {
      anchor.current = null;
      return;
    }
    anchor.current = {
      base: session.elapsed_seconds,
      at: Date.now(),
      running: session.status === "running",
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!session) return 0;
  const a = anchor.current;
  if (!a) return session.elapsed_seconds;
  if (!a.running) return a.base;
  return a.base + Math.floor((now - a.at) / 1000);
}
