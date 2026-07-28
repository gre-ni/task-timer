import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useMeta, useProjects, useStartTimer } from "../api/hooks";
import type { Project } from "../api/types";
import { Button } from "../components/Button";
import { Chip } from "../components/Chip";
import { projectIcon } from "../components/projectIcons";
import {
  BackIcon,
  PlayIcon,
  PlusIcon,
  PomodoroIcon,
  SearchIcon,
  StopwatchIcon,
} from "../components/Icons";
import { ProjectFormModal } from "../components/ProjectFormModal";
import { Segmented } from "../components/Segmented";
import { usePomodoro } from "../store/pomodoro";
import { swatch } from "../theme/palette";
import { formatTotal } from "../utils/time";

type Chosen = { project: Project | null } | null;

function Stepper({
  value,
  onChange,
  min = 1,
  max = 120,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  suffix: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="h-8 w-8 [@media(hover:none)]:h-11 [@media(hover:none)]:w-11 rounded-full border border-line-strong hover:bg-ink/5 text-lg leading-none"
      >
        −
      </button>
      <span className="tnum w-16 text-center font-medium">
        {value}
        <span className="text-muted text-xs ml-1">{suffix}</span>
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="h-8 w-8 [@media(hover:none)]:h-11 [@media(hover:none)]:w-11 rounded-full border border-line-strong hover:bg-ink/5 text-lg leading-none"
      >
        +
      </button>
    </div>
  );
}

export function StartTimer() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const { data: projects } = useProjects({ sort: "recent" });
  const [chosen, setChosen] = useState<Chosen>(null);
  const [mode, setMode] = useState<"stopwatch" | "pomodoro">("stopwatch");
  const [showNew, setShowNew] = useState(false);
  const start = useStartTimer();
  const { data: meta } = useMeta();
  const pomodoro = usePomodoro();

  const d = meta?.pomodoro_defaults;
  const [cfg, setCfg] = useState({ work: 25, short: 5, long: 15, rounds: 4 });
  // sync defaults once meta loads
  useEffect(() => {
    if (d)
      setCfg({
        work: d.work_minutes,
        short: d.short_break_minutes,
        long: d.long_break_minutes,
        rounds: d.rounds_before_long_break,
      });
  }, [d]);

  const filtered = (projects ?? []).filter((p) =>
    p.name.toLowerCase().includes(q.trim().toLowerCase())
  );

  async function startStopwatch() {
    const projectId = chosen?.project?.id ?? null;
    try {
      await start.mutateAsync({ project_id: projectId, kind: "stopwatch" });
    } catch {
      return; // reported by the mutation cache; don't navigate to a dead screen
    }
    navigate("/timer");
  }

  async function startPomodoro() {
    const projectId = chosen?.project?.id ?? null;
    pomodoro.begin(cfg, projectId);
    try {
      const session = await start.mutateAsync({
        project_id: projectId,
        kind: "pomodoro",
      });
      pomodoro.setSession(session.id);
    } catch {
      // begin() already put the store into a running state. Leaving it there
      // after a failed start would strand the app believing in a pomodoro that
      // has no session behind it, and TimerScreen would render the wrong view.
      pomodoro.reset();
      return;
    }
    navigate("/timer");
  }

  // ---- Step 1: choose a project ----
  if (!chosen) {
    return (
      <div className="space-y-6 max-w-xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 text-muted hover:text-ink text-sm"
        >
          <BackIcon width={18} height={18} /> Back
        </button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            What are you working on?
          </h1>
          <p className="text-muted text-sm mt-1">
            Pick a project so the time lands somewhere.
          </p>
        </div>

        <div className="relative">
          <SearchIcon
            width={18}
            height={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search or filter projects…"
            className="w-full rounded-full border border-line bg-surface pl-10 pr-4 h-11 text-sm outline-none focus:border-ink/20 placeholder:text-faint"
          />
        </div>

        <div className="space-y-2 max-h-[46vh] overflow-auto pr-1">
          {filtered.map((p) => {
            const Glyph = projectIcon(p.icon);
            const ps = swatch(p.color);
            return (
            <button
              key={p.id}
              onClick={() => setChosen({ project: p })}
              className="w-full flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 hover:shadow-soft transition-all text-left"
            >
              <Glyph width={18} height={18} style={{ color: ps.dot }} />
              <span className="flex-1 min-w-0 truncate font-medium">
                {p.name}
              </span>
              <span className="tnum text-sm text-muted">
                {formatTotal(p.total_seconds)}
              </span>
            </button>
            );
          })}
          <button
            onClick={() => setShowNew(true)}
            className="w-full flex items-center gap-3 rounded-xl border border-dashed border-line px-4 py-3 text-muted hover:text-ink hover:border-ink/20 transition-colors"
          >
            <PlusIcon width={18} height={18} /> New project
          </button>
        </div>

        <div className="pt-2 border-t border-line flex justify-center">
          <Button variant="ghost" onClick={() => setChosen({ project: null })}>
            Start without a project
          </Button>
        </div>

        <ProjectFormModal
          open={showNew}
          onClose={() => setShowNew(false)}
          onCreated={(p) => setChosen({ project: p })}
        />
      </div>
    );
  }

  // ---- Step 2: choose stopwatch or pomodoro ----
  const s = swatch(chosen.project?.color);
  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <button
        onClick={() => setChosen(null)}
        className="inline-flex items-center gap-1 text-muted hover:text-ink text-sm"
      >
        <BackIcon width={18} height={18} /> Choose a different project
      </button>

      <div className="flex items-center gap-3">
        <Chip
          color={chosen.project?.color ?? null}
          label={chosen.project?.name ?? "No project"}
        />
      </div>

      {/* One control to choose the mode, one panel that swaps beneath it, and
          one Start button shared by both — so the two modes are genuinely
          parallel rather than two competing cards. */}
      <Segmented
        label="Timer mode"
        value={mode}
        onChange={setMode}
        options={[
          {
            value: "stopwatch",
            label: "Stopwatch",
            icon: <StopwatchIcon width={17} />,
          },
          {
            value: "pomodoro",
            label: "Pomodoro",
            icon: <PomodoroIcon width={17} />,
          },
        ]}
      />

      <div
        // Floored at the taller mode's natural height so switching between
        // them doesn't move the Start button under the user's cursor.
        className="rounded-2xl border border-line p-5 min-h-[15.5rem]"
        style={{ backgroundColor: s.tint }}
      >
        {mode === "stopwatch" ? (
          <p className="text-muted text-sm">
            Just start counting. Pause, resume, stop whenever — the time is
            logged.
          </p>
        ) : (
          <>
            <p className="text-muted text-sm">
              Focus in set chunks with breaks.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Focus</span>
                <Stepper
                  value={cfg.work}
                  onChange={(v) => setCfg({ ...cfg, work: v })}
                  suffix="min"
                  max={120}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Short break</span>
                <Stepper
                  value={cfg.short}
                  onChange={(v) => setCfg({ ...cfg, short: v })}
                  suffix="min"
                  max={60}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Long break</span>
                <Stepper
                  value={cfg.long}
                  onChange={(v) => setCfg({ ...cfg, long: v })}
                  suffix="min"
                  max={60}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Rounds</span>
                <Stepper
                  value={cfg.rounds}
                  onChange={(v) => setCfg({ ...cfg, rounds: v })}
                  suffix="×"
                  min={1}
                  max={12}
                />
              </div>
            </div>
          </>
        )}
      </div>

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        onClick={mode === "stopwatch" ? startStopwatch : startPomodoro}
        disabled={start.isPending}
      >
        <PlayIcon width={18} height={18} />
        {start.isPending ? "Starting…" : "Start"}
      </Button>
    </div>
  );
}
