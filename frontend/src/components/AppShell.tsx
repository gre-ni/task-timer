import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { RunningPill } from "./RunningPill";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-5 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <span className="text-[19px] font-semibold tracking-tight">
              Hours
            </span>
            <span className="text-faint text-sm hidden sm:inline">
              · effort, accumulated
            </span>
          </Link>
          <RunningPill />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8 animate-fade-in">
        {children}
      </main>
    </div>
  );
}
