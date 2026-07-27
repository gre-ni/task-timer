import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "./client";
import type { Meta, Project, ProjectSort, Session, TimerKind } from "./types";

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
    mutationFn: (body: {
      project_id: number | null;
      duration_seconds: number;
      start_time?: string;
      note?: string | null;
    }) => api.post<Session>("/sessions", body),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["sessions", vars.project_id] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project", vars.project_id] });
    },
  });
}

export function useUpdateSession() {
  const qc = useQueryClient();
  return useMutation({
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
    },
  });
}

export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.del<void>(`/sessions/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project"] });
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
}

export function useTimerAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; action: "pause" | "resume" | "stop" }) =>
      api.post<Session>(`/timer/${args.id}/${args.action}`),
    onSuccess: () => invalidateAfterTimerChange(qc),
  });
}
