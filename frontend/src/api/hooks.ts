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

function invalidateAfterTimerChange(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["timer", "active"] });
  qc.invalidateQueries({ queryKey: ["projects"] });
  qc.invalidateQueries({ queryKey: ["project"] });
  qc.invalidateQueries({ queryKey: ["sessions"] });
  qc.invalidateQueries({ queryKey: ["stats"] });
}

export function useTimerAction() {
  const qc = useQueryClient();
  return useMutation({
    meta: { errorTitle: "Couldn't update the timer" },
    mutationFn: (args: { id: number; action: "pause" | "resume" | "stop" }) =>
      api.post<Session>(`/timer/${args.id}/${args.action}`),
    onSuccess: () => invalidateAfterTimerChange(qc),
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
