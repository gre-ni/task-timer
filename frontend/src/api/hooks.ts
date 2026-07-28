import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "./client";
import type {
  Meta,
  Project,
  ProjectSort,
  Session,
  Stats,
  TimerKind,
} from "./types";

// ---- Meta ----
export function useMeta() {
  return useQuery({
    queryKey: ["meta"],
    queryFn: () => api.get<Meta>("/meta"),
    staleTime: Infinity,
  });
}

// ---- Projects ----
export function useProjects(opts: { q?: string; sort?: ProjectSort } = {}) {
  const { q = "", sort = "recent" } = opts;
  return useQuery({
    queryKey: ["projects", { q, sort }],
    queryFn: () => {
      const params = new URLSearchParams({ sort });
      if (q.trim()) params.set("q", q.trim());
      return api.get<Project[]>(`/projects?${params.toString()}`);
    },
  });
}

export function useProject(id: number | undefined) {
  return useQuery({
    queryKey: ["project", id],
    queryFn: () => api.get<Project>(`/projects/${id}`),
    enabled: id != null,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't create the project" },
    mutationFn: (body: {
      name: string;
      color: string;
      icon?: string;
      description?: string | null;
    }) => api.post<Project>("/projects", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

export function useUpdateProject(id: number) {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't save the project" },
    mutationFn: (
      body: Partial<Pick<Project, "name" | "color" | "icon" | "description" | "archived">>
    ) =>
      api.patch<Project>(`/projects/${id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project", id] });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't delete the project" },
    mutationFn: (id: number) => api.del<void>(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

// ---- Sessions ----
export function useProjectSessions(projectId: number | undefined) {
  return useQuery({
    queryKey: ["sessions", projectId],
    queryFn: () => api.get<Session[]>(`/projects/${projectId}/sessions`),
    enabled: projectId != null,
  });
}

export function useAddManualSession() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't add that time" },
    mutationFn: (body: {
      project_id: number | null;
      duration_seconds: number;
      start_time?: string;
      note?: string | null;
      // Carried so an undone delete comes back as the kind it was, rather
      // than silently turning a pomodoro into a stopwatch.
      kind?: TimerKind;
    }) => api.post<Session>("/sessions", body),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["sessions", vars.project_id] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project", vars.project_id] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

export function useUpdateSession() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't save the session" },
    mutationFn: (args: {
      id: number;
      body: {
        duration_seconds?: number;
        start_time?: string;
        note?: string | null;
        project_id?: number | null;
      };
    }) => api.patch<Session>(`/sessions/${args.id}`, args.body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

/**
 * Deleting a session is optimistic: the row leaves immediately and an Undo
 * toast carries the risk instead of a confirmation dialog. Per NN/g, undo
 * beats confirmation for anything recoverable — it is both faster in the
 * common case and safer in the mistaken one, since a confirm you always say
 * yes to stops being read at all.
 */
export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't delete the session" },
    mutationFn: (id: number) => api.del<void>(`/sessions/${id}`),
    onMutate: async (id) => {
      // Stop any in-flight list refetch from landing after this and putting
      // the row back for a moment.
      await qc.cancelQueries({ queryKey: ["sessions"] });
      const previous = qc.getQueriesData<Session[]>({ queryKey: ["sessions"] });
      for (const [key, list] of previous) {
        if (list) {
          qc.setQueryData(
            key,
            list.filter((s) => s.id !== id)
          );
        }
      }
      return { previous };
    },
    onError: (_error, _id, onMutateResult) => {
      for (const [key, list] of onMutateResult?.previous ?? []) {
        qc.setQueryData(key, list);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// ---- Timer ----
export function useActiveTimer() {
  return useQuery({
    queryKey: ["timer", "active"],
    queryFn: () => api.get<Session | null>("/timer/active"),
  });
}

export function useStartTimer() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't start the timer" },
    mutationFn: (body: { project_id: number | null; kind: TimerKind }) =>
      api.post<Session>("/timer/start", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timer", "active"] }),
  });
}

type TimerActionName = "pause" | "resume" | "stop";

function invalidateAfterTimerChange(
  qc: ReturnType<typeof useQueryClient>,
  action: TimerActionName
) {
  qc.invalidateQueries({ queryKey: ["timer", "active"] });
  // Only stopping changes any total. Pausing used to refetch the project
  // list, every session list and the stats — the whole app — for a state
  // change that affects one row.
  if (action !== "stop") return;
  qc.invalidateQueries({ queryKey: ["projects"] });
  qc.invalidateQueries({ queryKey: ["project"] });
  qc.invalidateQueries({ queryKey: ["sessions"] });
  qc.invalidateQueries({ queryKey: ["stats"] });
}

/**
 * Pause and resume apply immediately and reconcile afterwards.
 *
 * Pausing a timer is the most direct manipulation in the app, and it used to
 * sit behind a full round-trip: the button greyed out, the icon didn't change,
 * and the clock kept counting until the server answered. Past NN/g's 0.1s
 * threshold the user stops believing they caused the effect.
 *
 * The elapsed value has to be advanced by hand here, not just the status.
 * useLiveElapsed re-anchors whenever elapsed_seconds or status changes, so
 * writing `paused` while leaving the server's last elapsed value in place
 * would freeze the clock at that stale number — the display would visibly jump
 * *backwards* on pause. dataUpdatedAt tells us how long ago that value was
 * true, which is the same anchoring the hook itself uses.
 */
export function useTimerAction() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't update the timer" },
    mutationFn: (args: { id: number; action: TimerActionName }) =>
      api.post<Session>(`/timer/${args.id}/${args.action}`),

    onMutate: async ({ action }) => {
      if (action === "stop") return { previous: null, skipped: true };
      await qc.cancelQueries({ queryKey: ["timer", "active"] });

      const state = qc.getQueryState<Session | null>(["timer", "active"]);
      const previous = state?.data ?? null;
      if (previous) {
        const drift =
          previous.status === "running"
            ? Math.floor((Date.now() - (state?.dataUpdatedAt ?? Date.now())) / 1000)
            : 0;
        const next: Session = {
          ...previous,
          status: action === "pause" ? "paused" : "running",
          elapsed_seconds: previous.elapsed_seconds + drift,
        };
        qc.setQueryData<Session>(["timer", "active"], next);
      }
      return { previous, skipped: false };
    },

    onError: (_error, _vars, onMutateResult) => {
      if (onMutateResult && !onMutateResult.skipped) {
        qc.setQueryData(["timer", "active"], onMutateResult.previous);
      }
    },

    onSuccess: (session, vars) => {
      // The server's own numbers win once they land — but only for pause and
      // resume. Clearing the active timer here on stop would re-render
      // TimerScreen into its <Navigate to="/"> fallback in the same tick the
      // mutation resolves, beating the view's own navigate to the project it
      // was timing. The invalidation in onSettled clears it a round-trip
      // later, by which point the view has already left.
      if (vars.action !== "stop") {
        qc.setQueryData<Session>(["timer", "active"], session);
      }
    },

    onSettled: (_data, _error, vars) => invalidateAfterTimerChange(qc, vars.action),
  });
}

/**
 * Throw a session away instead of logging it — the escape hatch for a timer
 * started by accident. Deleting works whatever state it is in, so there is no
 * need to stop it first.
 */
export function useDiscardTimer() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't discard the timer" },
    mutationFn: (id: number) => api.del<void>(`/sessions/${id}`),
    onSuccess: () => {
      qc.setQueryData(["timer", "active"], null);
    },
    onSettled: () => invalidateAfterTimerChange(qc, "stop"),
  });
}

// ---- Stats ----
export function useStats(opts: { days?: number; projectId?: number } = {}) {
  // The server buckets by calendar day, which only exists relative to a zone.
  const tzOffset = -new Date().getTimezoneOffset();
  const params = new URLSearchParams({
    days: String(opts.days ?? 371),
    tz_offset: String(tzOffset),
  });
  if (opts.projectId != null) params.set("project_id", String(opts.projectId));

  return useQuery({
    queryKey: ["stats", opts.days ?? 371, opts.projectId ?? null, tzOffset],
    queryFn: () => api.get<Stats>(`/stats?${params.toString()}`),
  });
}
