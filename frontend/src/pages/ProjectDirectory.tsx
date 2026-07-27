import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useProjects } from "../api/hooks";
import type { ProjectSort } from "../api/types";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { PlusIcon, SearchIcon } from "../components/Icons";
import { ProjectFormModal } from "../components/ProjectFormModal";
import { ProjectRow } from "../components/ProjectRow";
import { SortMenu } from "../components/SortMenu";
import { formatTotal } from "../utils/time";

export function ProjectDirectory() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<ProjectSort>("recent");
  const [showNew, setShowNew] = useState(false);
  const { data: projects, isLoading } = useProjects({ q, sort });
  // Deliberately unfiltered: the headline claims to describe "everything", so
  // it must not recompute against a search. Cached, so it costs one request.
  const { data: allProjects } = useProjects({ sort: "recent" });

  const total = allProjects?.reduce((sum, p) => sum + p.total_seconds, 0) ?? 0;
  const filtering = q.trim().length > 0;
  const filteredTotal =
    projects?.reduce((sum, p) => sum + p.total_seconds, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-muted text-sm mt-1">
            {formatTotal(total)} invested across everything
            {filtering && allProjects && (
              <span>
                {" · "}
                {projects?.length ?? 0} of {allProjects.length} shown ·{" "}
                {formatTotal(filteredTotal)} in this filter
              </span>
            )}
          </p>
        </div>
        {/* The rail owns this action on desktop; below lg the rail is hidden,
            so the page keeps its own CTA rather than losing it entirely. */}
        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate("/start")}
          className="shadow-soft lg:hidden"
        >
          Start timer
        </Button>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <SearchIcon
            width={18}
            height={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects…"
            className="w-full rounded-full border border-line bg-surface pl-10 pr-4 h-10 text-sm outline-none focus:border-ink/20 placeholder:text-faint transition-colors"
          />
        </div>
        <SortMenu value={sort} onChange={setSort} />
        <Button
          variant="subtle"
          onClick={() => setShowNew(true)}
          className="shrink-0"
          title="New project"
          aria-label="New project"
        >
          <PlusIcon width={18} height={18} />
          <span className="hidden sm:inline">New</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="text-muted text-sm py-10 text-center">Loading…</div>
      ) : projects && projects.length > 0 ? (
        <div className="space-y-2.5">
          {projects.map((p) => (
            <ProjectRow key={p.id} project={p} />
          ))}
        </div>
      ) : q ? (
        <EmptyState title="No projects match that search" subtitle={`Nothing for “${q}”.`} />
      ) : (
        <EmptyState
          title="No projects yet"
          subtitle="Create one, then start a timer whenever you put in a little effort. The hours accumulate."
          action={
            <Button variant="primary" onClick={() => setShowNew(true)}>
              <PlusIcon width={18} height={18} /> New project
            </Button>
          }
        />
      )}

      <ProjectFormModal open={showNew} onClose={() => setShowNew(false)} />
    </div>
  );
}
