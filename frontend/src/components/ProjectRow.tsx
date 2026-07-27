import { Link } from "react-router-dom";

import type { Project } from "../api/types";
import { swatch } from "../theme/palette";
import { formatTotal } from "../utils/time";

export function ProjectRow({ project }: { project: Project }) {
  const s = swatch(project.color);
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex items-center gap-4 rounded-2xl border border-line px-4 py-3.5 hover:shadow-soft hover:border-line transition-all"
      style={{ background: s.tint }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span
            className="h-3.5 w-3.5 rounded-full shrink-0"
            style={{ backgroundColor: s.dot }}
          />
          <span className="font-medium truncate">{project.name}</span>
        </div>
        <div className="text-[13px] text-muted truncate mt-1">
          {project.description || "No description"}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="tnum font-semibold">
          {formatTotal(project.total_seconds)}
        </div>
        <div className="text-[12px] text-faint">
          {project.session_count} session{project.session_count === 1 ? "" : "s"}
        </div>
      </div>
    </Link>
  );
}
