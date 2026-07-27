import { Link } from "react-router-dom";

import type { Project } from "../api/types";
import { swatch } from "../theme/palette";
import { formatTotal } from "../utils/time";

export function ProjectRow({ project }: { project: Project }) {
  const s = swatch(project.color);
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3.5 hover:shadow-soft hover:border-line transition-all"
    >
      <span
        className="h-9 w-9 rounded-xl shrink-0 flex items-center justify-center"
        style={{ backgroundColor: s.soft }}
      >
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: s.dot }}
        />
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-medium truncate">{project.name}</div>
        <div className="text-[13px] text-muted truncate">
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
