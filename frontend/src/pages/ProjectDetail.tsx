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
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DurationModal } from "../components/DurationModal";
import { EmptyState } from "../components/EmptyState";
import { EditProjectModal } from "../components/EditProjectModal";
import {
  BackIcon,
  ClockIcon,
  EditIcon,
  MoreIcon,
  PlusIcon,
  TrashIcon,
} from "../components/Icons";
import { Menu, MenuItem, MenuSeparator } from "../components/Menu";
import { SessionDayGroup } from "../components/SessionDayGroup";
import { toast } from "../components/Toast";
import { WeeklyBars } from "../components/charts/WeeklyBars";
import { projectIcon } from "../components/projectIcons";
import { swatch } from "../theme/palette";
import { groupSessionsByDay } from "../utils/sessions";
import { formatDuration, formatTotal } from "../utils/time";

/** Past this much logged time, deleting a project asks for its name. */
const TYPE_TO_CONFIRM_SECONDS = 10 * 3600;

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
  const restoreSession = useAddManualSession();
  const deleteProject = useDeleteProject();

  const [editProject, setEditProject] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
    try {
      await deleteProject.mutateAsync(projectId);
    } catch {
      return; // reported by the mutation cache; stay on the page
    }
    setConfirmDelete(false);
    toast({ title: `${project!.name} deleted` });
    navigate("/");
  }

  /**
   * No confirmation — the row goes immediately and Undo carries the risk.
   * Restoring re-creates the session from its own values, so it comes back
   * with the same duration, start time, note and kind but a new id.
   */
  function removeSession(session: Session) {
    deleteSession.mutate(session.id);
    toast({
      title: `${formatDuration(session.elapsed_seconds)} session deleted`,
      action: {
        label: "Undo",
        onClick: () =>
          restoreSession.mutate({
            project_id: session.project_id,
            duration_seconds: session.elapsed_seconds,
            start_time: session.start_time,
            note: session.note,
            kind: session.kind,
          }),
      },
    });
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
          {/* Edit and Delete used to sit 8px apart, which is how a misclick
              destroys a project and every hour under it. Delete now lives
              behind the overflow, last and in the danger tone. */}
          <div className="shrink-0">
            <Menu
              label="Project actions"
              trigger={
                <button
                  aria-label="Project actions"
                  className="p-2.5 rounded-xl text-ink/60 hover:bg-ink/5 hover:text-ink transition-colors"
                >
                  <MoreIcon width={18} height={18} />
                </button>
              }
            >
              <MenuItem
                icon={<EditIcon width={16} />}
                onSelect={() => setEditProject(true)}
              >
                Edit project
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                icon={<TrashIcon width={16} />}
                tone="danger"
                onSelect={() => setConfirmDelete(true)}
              >
                Delete project
              </MenuItem>
            </Menu>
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
                onDeleteSession={removeSession}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No sessions yet"
            subtitle="Start a timer, or add time you've already put in."
            action={
              <Button variant="outline" onClick={() => setAddTime(true)}>
                <PlusIcon width={18} height={18} /> Add time
              </Button>
            }
          />
        )}
      </div>

      <EditProjectModal
        project={project}
        open={editProject}
        onClose={() => setEditProject(false)}
      />

      {/* State the loss in numbers rather than "are you sure?" — the whole
          point of the app is the hours, so name how many are about to go.
          Past ten hours it asks for the name to be typed: at that size this is
          the most destructive thing the app can do. */}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete “${project.name}”?`}
        description={
          <>
            This also deletes{" "}
            <strong className="text-ink font-semibold">
              {project.session_count} session
              {project.session_count === 1 ? "" : "s"}
            </strong>{" "}
            and{" "}
            <strong className="text-ink font-semibold tnum">
              {formatTotal(project.total_seconds)}
            </strong>{" "}
            of logged time. This cannot be undone.
          </>
        }
        confirmLabel="Delete project"
        confirmPhrase={
          project.total_seconds >= TYPE_TO_CONFIRM_SECONDS
            ? project.name
            : undefined
        }
        tone="danger"
        busy={deleteProject.isPending}
        onConfirm={removeProject}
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
