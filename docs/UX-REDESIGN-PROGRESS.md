# UX redesign — branch progress

Branch: `worktree-ux-audit-handover`. **Not to be merged** until the redesign is
compared against `main` and accepted.

Implements `docs/UX-AUDIT.md` Part C. Phases 1–5 are complete; Phase 6 (the
audit's "Delight" pass) has not been started.

## Comparing the two versions

Three long-running processes, all started from the repo root:

| Port | What | How |
|---|---|---|
| 8000 | FastAPI backend, shared by both | `backend/.venv/bin/uvicorn app.main:app --reload --port 8000` |
| 5173 | **this branch**, with HMR | `cd frontend && VITE_DEV_PORT=5173 npx vite` |
| 5174 | **`main`**, frozen at `0c5cb87` | `cd .claude/worktrees/main-preview/frontend && VITE_DEV_PORT=5174 npx vite` |

`main` is checked out as a git worktree under `.claude/worktrees/main-preview`
with `node_modules` symlinked, so both versions run against the same data and
can be flipped between in two browser tabs.

## What each phase changed

| Phase | Commit | Covers |
|---|---|---|
| 1 — trust and correctness | `dae6cd7` | A3, A4, B11, A7, A12.1 |
| 2 — accessibility floor | `00943a1` | B2, B3, B19, B4 |
| 3 — the shell | `55415e3` | A10, A10b, A2, A5, A9, B1 |
| 4 — accumulation | `af76a47` | A1, plus the `/stats` endpoint |
| 5a — feedback | `dd2ca5b` | B14 |
| 5b — dialogs | `b3f0e65` | B10 |
| 5c — destructive actions | `50e067f` | A6 |
| 5d — sort control | `7598013` | B8, B7 |
| 5e — timer screens | `7c7ec42` | A8, B15, B18, B5 |
| 5f — shortcuts + cleanup | `7aaaa21` | A13, B20 |

## Deliberate deviations from the audit

Each of these was a judgement call, not an oversight.

- **`aria-modal` (B10).** The audit asks for `aria-modal="true"`. Radix Dialog
  1.1.23 does not set it; it marks everything outside the dialog `aria-hidden`
  instead, which is the stronger guarantee — `aria-modal` support is uneven.
  The check asserts the behaviour rather than the attribute.
- **Clock padding (B12).** The audit wants `00:04:32` on both timers. That
  removes the one remaining reflow at the hour mark but puts a permanent
  leading `00:` on every 25-minute pomodoro — a constant cost for a
  once-an-hour problem. Minutes are padded on both; the stopwatch adds hours
  only past the hour.
- **Bar colour (Phase 4).** Ranked project bars use one hue, not one per
  project. Bar length already encodes magnitude; colouring per project would
  spend the identity channel re-encoding it. Identity rides the coloured mark
  beside each name.
- **⌘K command palette (A13).** Not built. It is a feature rather than a fix,
  and the reason the audit gives for wanting it — cheap one-click start — was
  already delivered by A2's sidebar affordance.
- **B17 (the timer's `-mt-10`).** Untouched; it is not in Phase 5's scope.
- **B20l (`/timer` outside `AppShell`).** Left as is; the hard cut between the
  shell and the full-screen timer is arguably correct.

## Things worth not re-learning

- **A transformed ancestor captures `position: fixed`.** `AppShell`'s
  `animate-fade-in` leaves a transform on `<main>`, which becomes the
  containing block for anything fixed inside it. This bit twice — the modal and
  the chart tooltip — and both are fixed by portalling to `document.body`.
- **Radix restores focus to `<Dialog.Trigger>`.** Our dialogs are controlled by
  an `open` prop and render no Trigger, so `triggerRef` is null and focus falls
  to `<body>` on close. `useReturnFocus` captures the trigger *during render* —
  an effect is too late, because the content's focus scope has already moved
  focus by then.
- **An open dialog aria-hides the toast viewport.** A failed save inside a form
  cannot be reported by a toast; it is reported inline by `FormError`, and the
  global toast handler stands down while a dialog is open.
- **Optimistic pause must advance `elapsed_seconds`, not just `status`.**
  `useLiveElapsed` re-anchors on either, so writing `paused` alone freezes the
  clock at the server's last value and it visibly jumps *backwards*.
- **Never clear `["timer","active"]` synchronously on stop.** `TimerScreen`
  re-renders into its `<Navigate to="/">` fallback in the same tick and beats
  the view's own navigate, so finishing a timer lands on the directory instead
  of the project.
- Chromium ignores `scrollbar-gutter: stable` once `::-webkit-scrollbar` sets a
  custom width — hence `overflow-y: scroll` on `html`.
- Headless Chromium uses overlay scrollbars (width 0), which hides
  scrollbar-shift bugs entirely. Reproducing them needs `headless=False`.

## Verification

**All browser work must go through the sandbox harness.** It copies the real
database, runs a throwaway backend on 8100 and Vite on 5273, and prints the
real database's project count afterwards as proof it was untouched. Earlier in
this project an unsandboxed script destroyed real user data.

```
scratchpad/verify.sh                  # runs drive.py by default
RUN_SCRIPT=$PWD/runall.py verify.sh   # every suite
RUN_SCRIPT=$PWD/phase5_keys.py verify.sh
verify_prod.sh                        # same, against a production build
```

Current state: **125 checks across eight suites, all passing**; 14 backend
tests; `npx tsc -b` clean; no console errors.

| Suite | Checks |
|---|---|
| `drive.py` (core regression) | 15 |
| `phase5_toast.py` | 13 |
| `phase5_dialog.py` | 14 |
| `phase5_delete.py` | 21 |
| `phase5_timer.py` | 15 |
| `phase5_pomodoro.py` | 18 |
| `phase5_menu.py` | 16 |
| `phase5_keys.py` | 13 |

A caution learned repeatedly here: **most failures in these suites were bad
tests, not bad code** — case-sensitive matches against `uppercase` CSS,
locators pinned to text that the feature under test changes, key presses that
outran a React re-render, and a `time.sleep` inside a Playwright route handler
that blocks the driver and makes every timing assertion meaningless. Diagnose
the failure before changing the app.

## Still unbuilt, from the original spec

The **landing page** and the **auth / login / registration screens**. Backend
auth routes exist but are not gated (`auth_required: false`), so the app runs
as a single implicit user. Neither is part of the audit, so neither is in any
phase above.
