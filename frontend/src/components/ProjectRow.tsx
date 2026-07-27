import { Link } from "react-router-dom";

import type { Project } from "../api/types";
import { ClockIcon, SessionsIcon } from "./Icons";
import { projectIcon } from "./projectIcons";
import { swatch } from "../theme/palette";
import { formatTotal } from "../utils/time";

export function ProjectRow({ project }: { project: Project }) {
  const s = swatch(project.color);
  const Glyph = projectIcon(project.icon);
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex items-center gap-4 rounded-2xl border border-line px-4 py-3.5 hover:shadow-soft hover:border-line transition-all"
      style={{ background: s.tint }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <Glyph
            width={18}
            height={18}
            className="shrink-0"
            style={{ color: s.text }}
          />
          <span className="font-medium truncate">{project.name}</span>
        </div>
        <div className="text-[13px] text-muted truncate mt-1">
          {project.description || "No description"}
        </div>
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <div className="flex items-center gap-1.5">
          <ClockIcon width={15} height={15} style={{ color: s.dot }} />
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
    </Link>
  );
}
