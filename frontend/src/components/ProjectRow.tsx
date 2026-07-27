import { Link } from "react-router-dom";

import type { Project } from "../api/types";
import { useQuickStart } from "../hooks/useQuickStart";
import { swatch } from "../theme/palette";
import { formatTotal } from "../utils/time";
import { ClockIcon, PlayIcon, SessionsIcon } from "./Icons";
import { projectIcon } from "./projectIcons";

/**
 * A project in the directory.
 *
 * Neutral surface with the colour carried by a mark and a left edge bar, not a
 * fill: at full-row coverage every row is highlighted, so none of them is, and
 * the hours — the quantity that actually matters — lose the contest for
 * attention.
 */
export function ProjectRow({ project }: { project: Project }) {
  const s = swatch(project.color);
  const Glyph = projectIcon(project.icon);
  const { quickStart, isStarting } = useQuickStart();

  return (
    <div className="group relative rounded-2xl border border-line bg-surface hover:shadow-soft transition-shadow overflow-hidden">
      <span
        aria-hidden
        className="absolute left-0 top-0 bottom-0 w-[3px]"
        style={{ backgroundColor: s.dot }}
      />

      {/* Stretched overlay keeps the whole row clickable while leaving the
          play button above it in the stacking order. */}
      <Link
        to={`/projects/${project.id}`}
        className="absolute inset-0"
        aria-label={project.name}
      />

      <div className="flex items-center gap-4 pl-5 pr-4 py-3.5 pointer-events-none">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <Glyph
              width={18}
              height={18}
              className="shrink-0"
              style={{ color: s.dot }}
            />
            <span className="font-medium truncate">{project.name}</span>
          </div>
          {project.description && (
            <div className="text-[13px] text-muted truncate mt-1">
              {project.description}
            </div>
          )}
        </div>

        <div className="shrink-0 flex flex-col items-end gap-1 group-hover:opacity-0 transition-opacity">
          <div className="flex items-center gap-1.5">
            <ClockIcon width={15} height={15} className="text-faint" />
            <span className="tnum font-semibold">
              {formatTotal(project.total_seconds)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[12px] text-faint">
            <SessionsIcon width={13} height={13} />
            <span className="tnum">
              {project.session_count} session
              {project.session_count === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </div>

      <button
        onClick={() => quickStart(project.id)}
        disabled={isStarting}
        title={`Start timer on ${project.name}`}
        aria-label={`Start timer on ${project.name}`}
        className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-full bg-primary text-primary-fg h-9 pl-3 pr-4 text-[13px] font-medium opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity"
      >
        <PlayIcon width={14} height={14} />
        Start
      </button>
    </div>
  );
}
