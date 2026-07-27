import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { RunningPill } from "./RunningPill";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full flex">
      <Sidebar />

      {/* White cards over the warm canvas — the figure/ground the audit's own
          Toggl reference uses, and what makes a neutral row readable. */}
      <div className="flex-1 min-w-0">
        {/* Below lg the rail is hidden, so the wordmark returns to a top bar.
            The running pill stays on every breakpoint. */}
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-md lg:bg-transparent lg:border-transparent">
          <div className="mx-auto max-w-3xl px-5 h-14 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <span className="text-[19px] font-semibold tracking-tight">
                Hours
              </span>
            </Link>
            <div className="hidden lg:block" />
            <RunningPill />
          </div>
        </header>

        {/* The rail frames the column; it must not widen it. */}
        <main className="mx-auto max-w-3xl px-5 pb-16 pt-2 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
