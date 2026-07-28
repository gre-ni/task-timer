import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useProjects } from "../api/hooks";
import { useQuickStart } from "../hooks/useQuickStart";
import type { Shortcut } from "../hooks/useShortcuts";
import { useShortcuts } from "../hooks/useShortcuts";
import { useLastProject } from "../store/lastProject";
import { ShortcutsDialog } from "./ShortcutsDialog";

/** Focus the directory's search box, arriving there first if necessary. */
function focusSearch(navigate: (to: string) => void) {
  const find = () => document.querySelector<HTMLInputElement>("[data-search]");
  const input = find();
  if (input) {
    input.focus();
    input.select();
    return;
  }
  navigate("/");
  // The field is a route away; give React a frame to render it.
  requestAnimationFrame(() => requestAnimationFrame(() => find()?.focus()));
}

/**
 * The shortcuts that work anywhere. The timer screens bind Space and Escape
 * themselves, since those only mean anything while something is running.
 */
export function GlobalShortcuts() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { quickStart } = useQuickStart();
  // Ordered by time so the fallback, when nothing has been started on this
  // device yet, is the project the user actually spends time in.
  const { data: projects } = useProjects({ sort: "time_desc" });
  const lastId = useLastProject((s) => s.id);
  const [showHelp, setShowHelp] = useState(false);

  const onTimer = pathname === "/timer";

  const shortcuts = useMemo<Shortcut[]>(() => {
    const list: Shortcut[] = [{ key: "?", run: () => setShowHelp(true) }];
    if (onTimer) return list;

    list.push(
      {
        key: "s",
        run: () => {
          const target =
            projects?.find((p) => p.id === lastId) ?? projects?.[0];
          if (target) void quickStart(target.id);
        },
      },
      { key: "/", run: () => focusSearch(navigate) }
    );
    return list;
  }, [onTimer, projects, lastId, quickStart, navigate]);

  useShortcuts(shortcuts);

  return (
    <ShortcutsDialog open={showHelp} onClose={() => setShowHelp(false)} />
  );
}
