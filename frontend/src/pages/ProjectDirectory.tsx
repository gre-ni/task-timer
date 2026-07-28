import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useProjects } from "../api/hooks";
import type { ProjectSort } from "../api/types";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { SearchInput } from "../components/Field";
import { PlusIcon } from "../components/Icons";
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
        {/* Same action as the detail page's, so the same size. */}
        <Button
          variant="primary"
          onClick={() => navigate("/start")}
          className="shadow-soft lg:hidden shrink-0 whitespace-nowrap"
        >
          Start timer
        </Button>
      </div>

      <div className="flex items-center gap-2.5">
        <SearchInput
          data-search
          aria-label="Search projects"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search projects…"
          shortPlaceholder="Search"
        />
        <SortMenu value={sort} onChange={setSort} />
        <Button
          variant="subtle"
          onClick={() => setShowNew(true)}
          className="shrink-0"
          title="New project"
          aria-label="New project"
        >
          <PlusIcon width={18} height={18} />
          <span>New</span>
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
