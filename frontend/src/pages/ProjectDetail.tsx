import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  useAddManualSession,
  useDeleteProject,
  useDeleteSession,
  useProject,
  useProjectSessions,
  useStartTimer,
  useStats,
  useUpdateSession,
} from "../api/hooks";
import type { Session } from "../api/types";
import { Button } from "../components/Button";
import { DurationModal } from "../components/DurationModal";
import { EditProjectModal } from "../components/EditProjectModal";
import { BackIcon, ClockIcon, EditIcon, PlusIcon, TrashIcon } from "../components/Icons";
import { SessionDayGroup } from "../components/SessionDayGroup";
import { toast } from "../components/Toast";
import { WeeklyBars } from "../components/charts/WeeklyBars";
import { projectIcon } from "../components/projectIcons";
import { swatch } from "../theme/palette";
import { groupSessionsByDay } from "../utils/sessions";
import { formatTotal } from "../utils/time";

export function ProjectDetail() {
  const { id } = useParams();
  const projectId = Number(id);
  const navigate = useNavigate();

  const { data: project, isLoading } = useProject(projectId);
  const { data: sessions } = useProjectSessions(projectId);
  const { data: stats } = useStats({ days: 84, projectId });
  const startTimer = useStartTimer();
  const addManual = useAddManualSession();
  const updateSession = useUpdateSession();
  const deleteSession = useDeleteSession();
  const deleteProject = useDeleteProject();

  const [editProject, setEditProject] = useState(false);
  const [addTime, setAddTime] = useState(false);
  const [editing, setEditing] = useState<Session | null>(null);
  // Days the user has explicitly toggled; everything else uses the default
  // (most recent day open) so the list stays useful without any clicking.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const dayGroups = useMemo(
    () => groupSessionsByDay(sessions ?? []),
    [sessions]
  );

  const isExpanded = (key: string, index: number) =>
    overrides[key] ?? index === 0;

  const allExpanded =
    dayGroups.length > 0 && dayGroups.every((g, i) => isExpanded(g.key, i));

  const toggleAll = () =>
    setOverrides(
      Object.fromEntries(dayGroups.map((g) => [g.key, !allExpanded]))
    );

  if (isLoading || !project) {
    return <div className="text-muted text-sm py-10">Loading…</div>;
  }

  const s = swatch(project.color);
  const Glyph = projectIcon(project.icon);

  async function startForProject() {
    try {
      await startTimer.mutateAsync({ project_id: projectId, kind: "stopwatch" });
    } catch {
      return; // reported by the mutation cache; don't navigate to a dead screen
    }
    navigate("/timer");
  }

  async function removeProject() {
    if (!confirm(`Delete “${project!.name}” and all its sessions?`)) return;
    await deleteProject.mutateAsync(projectId);
    navigate("/");
  }

  return (
    <div className="space-y-8">
      <button
        onClick={() => navigate("/")}
        className="inline-flex items-center gap-1 text-muted hover:text-ink text-sm"
      >
        <BackIcon width={18} height={18} /> All projects
      </button>

      {/* Header */}
      <div className="relative rounded-2xl border border-line bg-surface p-6 overflow-hidden">
        <span
          aria-hidden
          className="absolute left-0 top-0 bottom-0 w-[3px]"
          style={{ backgroundColor: s.dot }}
        />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <Glyph width={24} height={24} style={{ color: s.dot }} />
              <h1 className="text-2xl font-semibold tracking-tight truncate">
                {project.name}
              </h1>
            </div>
            {project.description && (
              <p className="text-ink/60 mt-2">{project.description}</p>
            )}
            <div className="mt-4 flex items-baseline gap-2">
              <span className="tnum text-3xl font-semibold">
                {formatTotal(project.total_seconds)}
              </span>
              <span className="text-muted text-sm">
                · {project.session_count} session
                {project.session_count === 1 ? "" : "s"}
              </span>
            </div>
            {stats && (
              <div className="mt-1 text-[13px] text-muted tnum">
                {formatTotal(stats.month_seconds)} this month
                {stats.current_streak > 0 && (
                  <> · {stats.current_streak}-day streak</>
                )}
              </div>
            )}
          </div>
          {stats && stats.days.length > 0 && (
            <div className="hidden sm:block w-48 shrink-0 self-end">
              <div className="text-[11px] uppercase tracking-wider text-faint mb-1.5">
                Last 12 weeks
              </div>
              <WeeklyBars days={stats.days} weeks={12} height={40} />
            </div>
          )}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setEditProject(true)}
              className="p-2.5 rounded-xl text-ink/60 hover:bg-ink/5 hover:text-ink transition-colors"
              title="Edit project"
              aria-label="Edit project"
            >
              <EditIcon width={18} height={18} />
            </button>
            <button
              onClick={removeProject}
              className="p-2.5 rounded-xl text-ink/60 hover:bg-[#B4453C]/10 hover:text-[#B4453C] transition-colors"
              title="Delete project"
              aria-label="Delete project"
            >
              <TrashIcon width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Button variant="primary" onClick={startForProject}>
            <ClockIcon width={18} height={18} /> Start timer
          </Button>
          <Button variant="outline" onClick={() => setAddTime(true)}>
            <PlusIcon width={18} height={18} /> Add time
          </Button>
        </div>
      </div>

      {/* Sessions, bucketed by day */}
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-2">
          <h2 className="text-sm font-medium text-muted uppercase tracking-wide">
            Sessions
          </h2>
          {dayGroups.length > 0 && (
            <button
              onClick={toggleAll}
              className="text-[13px] text-muted hover:text-ink transition-colors"
            >
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          )}
        </div>
        {dayGroups.length > 0 ? (
          <div className="rounded-2xl border border-line bg-surface px-4">
            {dayGroups.map((group, index) => (
              <SessionDayGroup
                key={group.key}
                group={group}
                expanded={isExpanded(group.key, index)}
                onToggle={() =>
                  setOverrides((prev) => ({
                    ...prev,
                    [group.key]: !isExpanded(group.key, index),
                  }))
                }
                onEditSession={setEditing}
                onDeleteSession={(session) => {
                  if (confirm("Delete this session?"))
                    deleteSession.mutate(session.id);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line py-12 text-center text-muted text-sm">
            No sessions yet. Start a timer or add time manually.
          </div>
        )}
      </div>

      <EditProjectModal
        project={project}
        open={editProject}
        onClose={() => setEditProject(false)}
      />

      <DurationModal
        open={addTime}
        onClose={() => setAddTime(false)}
        title="Add time"
        submitLabel="Add time"
        onSubmit={async (seconds, note) => {
          await addManual.mutateAsync({
            project_id: projectId,
            duration_seconds: seconds,
            note: note || null,
          });
          toast({
            title: `${formatTotal(seconds)} added to ${project!.name}`,
          });
        }}
      />

      {editing && (
        <DurationModal
          open={!!editing}
          onClose={() => setEditing(null)}
          title="Edit session"
          submitLabel="Save"
          initialSeconds={editing.elapsed_seconds}
          initialNote={editing.note ?? ""}
          onSubmit={async (seconds, note) => {
            await updateSession.mutateAsync({
              id: editing.id,
              body: { duration_seconds: seconds, note: note || null },
            });
            toast({ title: `Session updated to ${formatTotal(seconds)}` });
          }}
        />
      )}
    </div>
  );
}
