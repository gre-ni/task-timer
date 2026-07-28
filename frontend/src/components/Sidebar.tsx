import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useProjects } from "../api/hooks";
import { useQuickStart } from "../hooks/useQuickStart";
import { swatch } from "../theme/palette";
import { formatTotal } from "../utils/time";
import { ClockIcon, PlayIcon, PlusIcon } from "./Icons";
import { ProjectFormModal } from "./ProjectFormModal";
import { projectIcon } from "./projectIcons";

/**
 * Persistent project rail.
 *
 * Doubles as an always-visible accumulation ranking: projects are ordered by
 * time invested with the total right-aligned, so a slice of the app's premise
 * is on screen at all times without navigating to a chart.
 */
export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showNew, setShowNew] = useState(false);
  const { data: projects } = useProjects({ sort: "time_desc" });
  const { quickStart, isStarting } = useQuickStart();

  const onDirectory = location.pathname === "/";
  const onStats = location.pathname === "/stats";

  return (
    <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-line bg-canvas h-screen sticky top-0">
      <div className="px-4 pt-5 pb-3">
        <Link to="/" className="flex items-baseline gap-1.5">
          <span className="text-[19px] font-semibold tracking-tight">Hours</span>
          <span className="text-faint text-[12px]">· effort, accumulated</span>
        </Link>
      </div>

      <div className="px-3 pb-3">
        <button
          onClick={() => navigate("/start")}
          className="w-full inline-flex items-center gap-2 rounded-xl bg-primary text-primary-fg px-3 h-10 text-sm font-medium hover:bg-ink transition-colors"
        >
          <ClockIcon width={17} height={17} />
          Start timer
        </button>
      </div>

      <nav className="px-3 pb-2 space-y-0.5">
        <Link
          to="/"
          className={`flex items-center gap-2.5 rounded-lg px-3 h-9 text-sm transition-colors ${
            onDirectory ? "bg-ink/[0.06] font-medium" : "text-muted hover:bg-ink/[0.04]"
          }`}
        >
          All projects
        </Link>
        <Link
          to="/stats"
          className={`flex items-center gap-2.5 rounded-lg px-3 h-9 text-sm transition-colors ${
            onStats ? "bg-ink/[0.06] font-medium" : "text-muted hover:bg-ink/[0.04]"
          }`}
        >
          Accumulated
        </Link>
      </nav>

      <div className="px-6 pt-3 pb-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-faint">
          Projects
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3">
        {projects && projects.length > 0 ? (
          <ul className="space-y-0.5">
            {projects.map((p) => {
              const s = swatch(p.color);
              const Glyph = projectIcon(p.icon);
              const selected = location.pathname === `/projects/${p.id}`;
              return (
                <li key={p.id} className="group relative">
                  {/* Tint marks "you are here" — the one list where a fill
                      encodes state rather than identity. */}
                  <Link
                    to={`/projects/${p.id}`}
                    className={`flex items-center gap-2.5 rounded-lg pl-2.5 pr-2 h-9 text-sm transition-colors ${
                      selected ? "font-medium" : "hover:bg-ink/[0.04]"
                    }`}
                    style={selected ? { background: s.tint } : undefined}
                  >
                    <Glyph
                      width={15}
                      height={15}
                      className="shrink-0"
                      style={{ color: s.dot }}
                    />
                    <span className="flex-1 min-w-0 truncate">{p.name}</span>
                    <span className="tnum text-[12px] text-faint group-hover:opacity-0 transition-opacity">
                      {formatTotal(p.total_seconds)}
                    </span>
                  </Link>
                  {/* Sits above the link so the row stays fully clickable. */}
                  <button
                    onClick={() => quickStart(p.id)}
                    disabled={isStarting}
                    title={`Start timer on ${p.name}`}
                    aria-label={`Start timer on ${p.name}`}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full grid place-items-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-ink/10 transition-opacity"
                  >
                    <PlayIcon width={14} height={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <button
            onClick={() => setShowNew(true)}
            className="w-full rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-[13px] text-muted hover:text-ink transition-colors text-left"
          >
            + Create your first project
          </button>
        )}
      </div>

      <div className="px-3 pb-4 pt-1 border-t border-line">
        <button
          onClick={() => setShowNew(true)}
          className="w-full inline-flex items-center gap-2 rounded-lg px-3 h-9 text-sm text-muted hover:bg-ink/[0.04] hover:text-ink transition-colors"
        >
          <PlusIcon width={16} height={16} />
          New project
        </button>
      </div>

      <ProjectFormModal open={showNew} onClose={() => setShowNew(false)} />
    </aside>
  );
}
