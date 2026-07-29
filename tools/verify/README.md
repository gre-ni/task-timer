# Verification harness

Browser checks that run against a **throwaway copy** of the database.

## The rule

**Never point Playwright at the running dev stack.** Ports 8000 / 5173 / 5174
serve the real `backend/task_timer.db`. Earlier in this project an unsandboxed
script deleted a real project and every session under it.

`verify.sh` copies the database, starts a backend on **8100** and Vite on
**5273**, runs one script against those, tears both down, and prints the real
database's project count afterwards as proof it was untouched. Check that line.

## Running

```bash
bash tools/verify/verify.sh                                   # drive.py, the core regression
RUN_SCRIPT=$PWD/tools/verify/runall.py bash tools/verify/verify.sh   # every suite
RUN_SCRIPT=$PWD/tools/verify/phase5_keys.py bash tools/verify/verify.sh
bash tools/verify/verify_prod.sh                              # against a production build
```

Requires `playwright` (`pip install playwright && playwright install chromium`)
and the backend venv at `backend/.venv`.

Scripts receive `VERIFY_BASE`, `VERIFY_API` and `VERIFY_DB` in the environment.
Working files land in `run/` and screenshots in `shots/`; both are gitignored.

## Suites

| File | Covers |
|---|---|
| `drive.py` | core regression — directory, search, sort, full stopwatch flow, detail |
| `a11y_check.py` | contrast and focus floor |
| `phase1.py` `phase3.py` `phase4.py` | those phases' audit items |
| `phase5_toast.py` | feedback, inline form errors, toast focus |
| `phase5_dialog.py` | the dialog contract |
| `phase5_delete.py` | delete consequences and undo |
| `phase5_timer.py` | discard, optimistic pause |
| `phase5_pomodoro.py` | segmented mode control, pomodoro progress |
| `phase5_menu.py` | sort control semantics |
| `phase5_keys.py` | keyboard shortcuts |

125 checks at the last full run.

## When something fails

Diagnose before changing the app. In practice most red here has been the test,
not the code:

- case-sensitive matches against text that `uppercase` CSS transforms
- locators pinned to the very text the feature under test changes
- key presses fired back-to-back, outrunning a React re-render
- `time.sleep` inside a Playwright route handler — it blocks the driver
  thread, so any timing assertion around it measures nothing
- `wait_for_url`, which waits for a `load` event that client-side routing
  never fires; wait on `location.pathname` instead
- headless Chromium's overlay scrollbars (width 0) hide scrollbar-shift bugs
  entirely; reproducing those needs `headless=False`

Write the check so it *can* fail. Two checks here once passed vacuously —
printing a count instead of asserting it, and printing a URL instead of
asserting it. The second was hiding a real regression.
