# Hours — UX & UI Audit / Handover

**Audited build:** `main` @ `b10a836`
**Date:** 27 July 2026
**Scope:** the whole React frontend (`frontend/src`) — every route, every component, every state.

---

## How this audit was done

1. **Static read** of all 27 frontend source files — pages, components, stores, hooks, API layer, design tokens.
2. **Live browser capture** via Playwright at three viewports (1440×900 @2×, 390×844 @3× touch, 320×700), across static screens *and* live timer states (running, paused, minimised, post-finish). 25 screenshots.
3. **Numeric contrast analysis** of every token pair actually rendered by the app (script + results in Appendix B). Nothing about colour in this document is eyeballed.
4. **Competitive reference** against Mobbin — time trackers (Toggl Track iOS + web, ClickUp, Jobber, Bonsai), focus apps (Opal, Tiimo, Life Reset), and deliberately out-of-niche apps for pure UI craft (Apple Mail, The Atlantic, Freeform, Linktree, Perplexity, Cloudflare, Relume, Lindy, Todoist, Streaks, AllTrails, adidas Running).

### How to read a finding

Every finding has the same four parts: **what's wrong**, **where** (file:line or screenshot), **why it's wrong** (a named principle with a source), and **what to do** (a concrete instruction). Severity:

| | |
|---|---|
| 🔴 **Critical** | Breaks the product's own premise, loses user data/trust, or fails accessibility law. Fix first. |
| 🟠 **Major** | Costs the user real time or causes recurring confusion. |
| 🟡 **Minor** | Inconsistency or polish gap. Individually small, collectively the difference between "a project" and "a product". |

---

## Executive summary

The app has a genuinely good *taste* level — the restrained warm-neutral canvas, the tabular-numeral clock, the pastel tag palette, and the "effort, accumulated" positioning are all better than most of what's on Mobbin in this category. The problems are not aesthetic instinct. They are **three structural mistakes**, repeated everywhere:

1. **The product does not deliver its own promise.** The pitch is *"effort accumulates as the reward."* There is not a single chart, streak, heatmap, week total, or trend anywhere in the app. Accumulation is shown only as a static `12h 30m` string. Todoist, Streaks, Open, adidas Running and AllTrails all lead with exactly this visualisation — it's the *entire* reason those apps retain users. → **A1**
2. **Starting a timer is 3+ clicks and a full page navigation.** The premise is *"timers should be spontaneous to start."* Toggl does it in one click from any screen, and keeps a persistent "What are you working on?" bar at the top of every page. → **A2**
3. **Colour is used as decoration where it should be used as data, and as data where it should be constant.** Every project row is flooded with its own pastel tint (destroying scannability), while the single most important button in the app — *Finish & log* — changes colour depending on which project you picked. Colour *tagging* is a strength and is being kept; what changes is that colour moves from fill to mark, and gets a single consistent rule. → **A5** (see *The colour rule*), **B1**
4. **Everything is a centred column with no navigation**, in an app whose structure is textbook master–detail. → **A10**, now a settled decision: a persistent Notion/Height-style left sidebar holding the colour-tagged project list.

Beneath those, there is a consistent accessibility floor problem: **11 of the app's text/UI colour pairs fail WCAG 2.2 AA**, including every muted label, every project dot, every border, and every focus ring (Appendix B).

**If you fix five things, fix these:** A10 (sidebar — it unlocks A1 and A2), A2 (one-click start), A1 (accumulation view), B2 (contrast floor — a prerequisite for the sidebar's dots), B1 (constant primary colour).

---

# PART A — Overall User Experience

*Structure, information architecture, flow, and product gaps. These change what the app **is**.*

---

### 🔴 A1. The core promise — accumulation — is never visualised

**Where:** Everywhere. `ProjectDirectory.tsx:29`, `ProjectDetail.tsx:84-92`. No chart component exists in the codebase.

**What's wrong:** The app's tagline is "effort, accumulated". Its entire emotional proposition is that hours pile up into something you can be proud of. What the user actually sees is a plain string — `2h 32m` — and a flat, reverse-chronological list of sessions. There is no week total, no month total, no trend, no streak, no "best day", no comparison to last week. The reward loop the product is named after is not implemented.

**Why it's wrong:** The **Goal-Gradient Effect** ([Laws of UX](https://lawsofux.com/goal-gradient-effect/)) — motivation increases as visible progress toward a goal increases. Progress that is not *visible* cannot motivate. Related: **Von Restorff / isolation effect** — the thing you want remembered must be visually distinct, and right now the number that matters looks like every other label.

**Competitors, in and out of niche:**
- [Streaks (iOS)](https://mobbin.com/screens/d900f537-9a31-4f00-9c2f-a6772582f762) — the canonical treatment: a three-up stat row (`2 BEST STREAK` / `100% ALL TIME` / `11 COMPLETIONS`) above a weekly bar chart and a time-of-day curve. Enormous information density, zero clutter.
- [Todoist (iOS)](https://mobbin.com/screens/e1fbf825-ec5c-49a7-a306-a3c35fd09439) — `Daily / Weekly / Karma` segmented control, a weekly goal (`5/30 tasks`), a streak with an all-time record, and a 4-week bar chart. Note it explicitly shows *"Longest: 0 weeks (Jun 6 2022 – Jun 6 2022)"* — it dignifies even an empty record.
- [AllTrails (iOS)](https://mobbin.com/screens/871e4811-d0b9-4c92-94c2-2b58c7ce2c5a) — "Lifetime stats" as a row of four circular icon-stats, then an annual bar chart, then "Personal bests". This is almost exactly the structure Hours needs.
- [adidas Running (iOS)](https://mobbin.com/screens/9d27ac65-a9fa-4bad-98e6-3b48462e1337) — a flame + `1 week / 5 activities / current streak`, then a goal ring.
- [Open (iOS)](https://mobbin.com/screens/a9a3f387-4d20-410c-9f06-3f3bb2b90552) — a 7-day strip with `2 DAY STREAK / 1 WEEK STREAK` and `MINUTES PRACTICED` — the closest analogue to time-based (not count-based) accumulation.

> **Platform note.** The competitor screens above are iOS, where this pattern is most mature — but Hours is **desktop-first web with mobile responsiveness**, and the desktop form is materially different. Those references establish *what to show*; the section below establishes *how to lay it out at 1440px*. The web dashboard genre is covered separately in **D6**, because it is a monoculture and worth avoiding rather than copying.

**Instruction:**
1. Add a **`/stats` route** as a first-class surface in the sidebar (A10). Desktop-first layout, not a stacked mobile column:
   - **A contribution grid as the hero** — 53 columns × 7 rows of days, cell opacity scaled to that day's total. This is the single best accumulation form for Hours and it is **desktop-native**: it needs ~740px of width to breathe, which you have and a phone doesn't. It shows a full year at a glance, it makes streaks self-evident without computing them, and it rewards *consistency* rather than *completion* — exactly the product's thesis. Below `lg:`, degrade to a horizontally scrolling 12-week window, or fall back to the 7-day bar strip.
   - **A stat row above it**, three or four up: `THIS WEEK · THIS MONTH · ALL TIME · CURRENT STREAK`. Small-caps labels, large tabular figures (see D3).
   - **Per-project breakdown beside it**, not beneath — at 1440px you have room for a two-column split that mobile forces into a stack. Ranked bars, longest first.
2. Put a **7-day bar strip in the sidebar or directory header** so a slice of this is visible without navigating.
3. On `ProjectDetail`, replace the bare `formatTotal` line with a **12-week sparkline** for that project plus `total · this month · best week`.
4. Group the session list by **day with a per-day subtotal right-aligned**, as [Toggl Track](https://mobbin.com/screens/e2898c81-c881-4ea0-9ed3-5c38c11fd99d) does (`Today 3:54:58`). ~20 lines, and it converts a flat log into felt accumulation.
5. **Use hover.** You are on desktop: every chart gets a crosshair and a readout on hover. [Tonal's](https://mobbin.com/screens/7b996db9-f556-4656-aea3-ac8e76be62aa) static `BEST MONTH` callout becomes a live tooltip. This is free differentiation from the iOS references, which can't do it.
6. Do **not** add a completion percentage or a goal the user can fail. The differentiation is that effort counts even when nothing is finished — a goal ring would betray that. Streaks and totals only.

---

### 🔴 A2. Starting a timer costs 3 clicks and a page navigation

**Where:** `ProjectDirectory.tsx:32-39` → `/start` → `StartTimer.tsx:137` (pick project) → `StartTimer.tsx:190` (pick mode) → `/timer`.

**What's wrong:** The stated premise is that timers should be **spontaneous**. The actual flow is: click *Start timer* → leave the page → scan a project list → click a project → land on a mode-chooser → click *Stopwatch*. Three deliberate clicks and two full route changes before a single second is counted. Worse, the most common case by far — *"start the thing I always start"* — is not privileged in any way; the most-used project is as far away as the least-used.

Even from a project's own detail page, there is no way to start without first navigating into that project.

**Why it's wrong:** **Fitts's Law** ([Laws of UX](https://lawsofux.com/fittss-law/)) — time-to-target is a function of distance and size; here the target isn't just far, it doesn't exist on the screen where the intent forms. **Hick's Law** ([Laws of UX](https://lawsofux.com/hicks-law/)) — the mode-chooser interposes a decision (stopwatch vs pomodoro) that the user has almost always already made and rarely changes. And **Jakob's Law** ([Laws of UX](https://lawsofux.com/jakobs-law/)) — users expect Hours to work like the time trackers they already know, and every one of those starts in one click.

**Competitors:**
- [Toggl Track web](https://mobbin.com/screens/d2f3d349-f46c-4c8a-88e0-966bf3e1d19a) — the reference implementation. A persistent bar pinned to the top of *every* page: `What are you working on?` + tag/project/billable icons + a live `0:00:00` + a large circular ▶. One click, from anywhere, ever. Note also `TODAY TOTAL 0:52:14` and `WEEK TOTAL 0:52:14` sitting permanently in the sub-header.
- [Toggl Track iOS](https://mobbin.com/screens/e2898c81-c881-4ea0-9ed3-5c38c11fd99d) — a persistent `I'm working on...` field with a big pink circular ▶ FAB, *and* a ▶ on every past entry to instantly resume that exact task. Restarting yesterday's work is one tap.
- [ClickUp](https://mobbin.com/screens/f370df61-e511-4fc2-b93d-4653f9512908) — green ▶ on every row; `Timer / Manual / Range` as a segmented control rather than a separate page.
- [Tiimo](https://mobbin.com/screens/c3fc7fe3-d701-4586-9748-9746be5d6864) — a `⏱ Start focus` pill permanently in the top-right of the home screen.

**Instruction:**
1. **Put a ▶ button on every `ProjectRow`.** It starts a stopwatch on that project immediately and navigates to `/timer`. This is the single highest-value change in this document. It reduces the common path from 3 clicks to 1 and it makes the directory the app's real home.
   - The row is currently a `<Link>` wrapping everything (`ProjectRow.tsx:11`), so you must restructure: make the row a `<div className="relative">`, put the `<Link>` as a stretched overlay (`absolute inset-0`), and place the ▶ `<button>` above it with `relative z-10`. Otherwise the button will be swallowed by the link.
2. **Add a persistent start affordance to `AppShell`.** When no timer is running, the header's right slot (currently occupied by `RunningPill`, which renders `null` when idle — `RunningPill.tsx:17`) should show a compact `▶ Start` button instead of nothing. That dead space is the most valuable real estate in the app.
3. **Remember the last mode and skip step 2.** Persist `lastKind` in the pomodoro store. `Start timer` should launch the last-used mode directly; demote mode selection to a small `Pomodoro instead?` text link on the running screen or a long-press/secondary action. Keep the two-card chooser only for a first-run user.
4. **Add `Start timer` to the project row's hover state on desktop and always-visible on touch** — see A7 for why hover-only is not acceptable.

---

### 🔴 A3. Filtering the list silently rewrites your lifetime total

**Where:** `ProjectDirectory.tsx:21` — `const total = projects?.reduce(...)` sums the **filtered** array — rendered at `:29` as `{formatTotal(total)} invested across everything`.

**What's wrong:** Type anything into search and the headline total recomputes against the visible subset while still claiming to describe *"everything"*. Screenshot `07-empty-search` shows the app confidently reporting **`0h invested across everything`** while the user has hundreds of logged hours. For an app whose entire emotional payload is that number, telling the user their accumulated effort is zero is the worst possible bug.

**Why it's wrong:** NN/g heuristic #1, **Visibility of system status**, and #2, **Match between system and the real world** ([NN/g: 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)). A label that says "everything" must describe everything. This is a trust bug, not a maths bug.

**Instruction:** Fetch the unfiltered total separately (a `useProjects()` call with no `q`, or better, a `total_seconds` field on the existing `/meta` endpoint — `useMeta()` already exists at `hooks.ts:11` with `staleTime: Infinity` and is currently unused for this). Keep the headline stable regardless of the filter. If you want to show a filtered subtotal, label it explicitly: `3 of 12 projects · 40h in this filter`.

---

### 🔴 A4. A running pomodoro does not survive a reload

**Where:** `TimerScreen.tsx:10-12` — `const pomodoroActive = usePomodoro((s) => s.active)` is checked *first*, and that flag lives only in a client-side Zustand store. `store/pomodoro.ts` has no persistence middleware.

**What's wrong:** Pomodoro phase, round count, break end-time and pause state exist only in browser memory. Reload the tab, close the laptop, or open the app on another device and the pomodoro is gone — the app falls back to `useActiveTimer()` and renders the **stopwatch** view for what is actually a pomodoro session. This is empirically confirmed: screenshot `25-pomodoro-mobile` was captured on a running pomodoro in a fresh browser context and shows a stopwatch face.

The break phases are worse: they are *purely* client-side (`PomodoroView.tsx:42`, `breakEndsAt`), so a break has no server representation at all and cannot be recovered.

**Why it's wrong:** NN/g heuristic #1 again, plus **error prevention** (#5). A timer app that loses timers has no primary function. Users treat a running timer as durable state — that expectation is universal (Jakob's Law).

**Instruction:**
1. Persist the pomodoro store with `zustand/middleware`'s `persist` to `localStorage` at minimum. This is a ~5-line change and fixes the common case immediately.
2. Properly: move phase/round/break state to the server. The `sessions` table already stores `kind: "pomodoro"`; add `phase`, `round_index`, and `phase_ends_at`. Then `TimerScreen` can branch on server state alone and the client store becomes a cache.
3. Reverse the branch order in `TimerScreen.tsx`: check the **server's** active session first and use its `kind` to choose the view. The current order lets stale client state win over server truth.

---

### 🟠 A5. Every project row is flooded with colour, so nothing stands out

**Where:** `ProjectRow.tsx:13-15` — `style={{ background: s.tint }}` on the whole row. Also `ProjectDetail.tsx:66-69` and `StartTimer.tsx:194`.

**What's wrong:** The directory is a stack of rose, peach, amber, sage, mint, sky, lilac and slate blocks. Colour is the strongest pre-attentive visual channel there is, and here it's spent on a purely *nominal* attribute (which project this is) that the name already communicates. The result: no row is emphasised, the eye has no entry point, and the genuinely important quantity — hours — is rendered in the same weight on every row. Screenshot `01-directory-desktop` reads as a swatch palette, not a list.

The app already contains the correct answer. **Step 1 of the start flow** (`StartTimer.tsx:137`, screenshot `12-start-mobile`) renders the *same projects* as clean white cards with a small coloured dot and the total right-aligned — and it is dramatically more scannable. Two views, same data, opposite treatments (see A9).

**Why it's wrong:** **Von Restorff effect** ([Laws of UX](https://lawsofux.com/von-restorff-effect/)) — when everything is highlighted, nothing is. Also NN/g heuristic #8, **Aesthetic and minimalist design**: every unit of colour competes with the units that carry meaning.

**Competitors:** [Toggl Track iOS](https://mobbin.com/screens/e2898c81-c881-4ea0-9ed3-5c38c11fd99d) puts entries on **white cards over a tinted canvas** and lets a **single 8px coloured dot** carry project identity — the exact inversion of Hours. [Toggl web](https://mobbin.com/screens/d2f3d349-f46c-4c8a-88e0-966bf3e1d19a) does the same with `● Project 1` as an inline coloured label. [Amie](https://mobbin.com/screens/fdd714e9-13b9-48ad-965f-4d93f147ba8f) and [monday.com](https://mobbin.com/screens/e132bb62-371c-4419-af64-fa65ef34c343) both hold rows neutral and reserve fills for *status*, which is ordinal and worth encoding.

> **Not a case against colour tagging.** Colour tagging stays — it is a genuine strength of the product and it is being kept deliberately. The objection is narrow and specific: **colour at ~100% ink coverage on a full-width content row**. The same colour at ~1% coverage — a dot, a 3px left bar, an inline label — identifies a project *better*, because it stays legible as an index instead of competing with its neighbours. The fix moves colour from fill to mark; it does not remove it. See the colour rule below.

**Instruction:**
1. `ProjectRow` background → `bg-surface` (white). Keep the `s.dot` swatch, and add a 3px left edge bar in `s.dot` if you want the tag to read more strongly at a glance — that's the `--line`-cheap way to make colour louder without flooding the row.
2. Let *hours* carry the visual weight instead. Scale the total's weight by magnitude, or right-align a thin horizontal bar proportional to the project's share of total time — this delivers a slice of A1 at zero extra cost.

#### The colour rule

One rule, applied everywhere, resolves every colour inconsistency in this document:

| Surface | Colour treatment | Encodes | Why |
|---|---|---|---|
| **Sidebar project list** (A10) | `s.dot` — 8–10px dot beside the name | **identity** | A narrow column of aligned dots reads as a scannable vertical index. This is where colour tagging is strongest — Height, Asana, Linear, Todoist and ChatGPT all do exactly this. |
| **Sidebar selected row** | `s.tint` background | **state** ("you are here") | Todoist's pattern. Tint is legitimate here because only one row ever has it. |
| **Content rows / cards** | `s.dot` only, white surface | identity | Never a tint fill — that's the finding above. |
| **Chips & inline labels** | `s.soft` fill + `s.text` label | identity | Already correct in `Chip.tsx`. |
| **Full-screen running timer** | `s.tint` full-bleed background | **state** ("you are inside this project *right now*") | One project on screen, nothing to compete with. The single best use of colour in the app today — keep it exactly as is. |
| **Primary action buttons** | `--primary`, never `s.*` | nothing | The accent must be constant to be learnable. See **B1**. |

The through-line: **colour identifies in the index, confirms in the timer, and never fills a list row or a button.**

Note that this makes fixing the dot contrast (**B2**) more urgent, not less. An 8px dot in a 220px sidebar is a much smaller target for the eye than a full-width tinted row was, so amber at 1.56:1 will simply disappear. Darkening the eight `dot` values is a prerequisite for the sidebar, not an optional follow-up.

---

### 🟠 A6. Destructive actions use native `confirm()` and offer no undo

**Where:** `ProjectDetail.tsx:51` — `if (!confirm(\`Delete "${project!.name}" and all its sessions?\`))`; `ProjectDetail.tsx:135` — `if (confirm("Delete this session?"))`.

**What's wrong:** Deleting a project destroys every session under it — potentially hundreds of hours, the single thing this app exists to protect — behind a browser-chrome `confirm()` dialog. It is unstyled, unbranded, non-localisable, untestable, appears at the top of the viewport detached from the content, cannot be dismissed by clicking away, and looks identical to a scam popup. The session-delete confirm doesn't even name what's being deleted or say how long it was. There is no undo anywhere in the app.

**Why it's wrong:** NN/g heuristic #3, **User control and freedom** — "users need a clearly marked emergency exit". NN/g's [Confirmation Dialogs Can Prevent User Errors (If Not Overused)](https://www.nngroup.com/articles/confirmation-dialog/) is explicit that **undo is preferable to confirmation**, and that confirmations should be reserved for the genuinely irreversible — and when used, must state the consequence.

**Competitors:** The pattern is completely settled across every category on Mobbin:
- [Relume](https://mobbin.com/screens/4bc93d85-683e-4461-8e1a-fd1b519f240d) — *"Delete this project? You are about to delete **Untitled Project**. Once deleted, this project will no longer be accessible."* + `Cancel` / red `Delete`. Names the item; states the consequence in a second sentence.
- [Lindy](https://mobbin.com/screens/541ad8e0-1d7d-441b-bbf7-daf3e59e76d3) — puts the object name **in the button itself**: `Delete SLMobbin Email Agent (Copy)`, so a misclick is nearly impossible.
- [Perplexity](https://mobbin.com/screens/b0890563-72e1-4433-a114-6d6a388b05ce) — minimal, but still states "cannot be recovered once deleted".
- [Cloudflare](https://mobbin.com/screens/aa928ac1-4a1d-4b8c-9ccb-be35211cdca8) — **type-to-confirm** for the truly irreversible: you must type the resource name. Appropriate for "delete a project and 300 hours of history".

**Instruction:**
1. Replace both `confirm()` calls with the app's own `Modal`. You already have it (`components/Modal.tsx`) — there is no excuse for browser chrome here.
2. **Project deletion:** state the loss numerically — *"Delete **Writing the novel**? This also deletes **17 sessions** and **32h 10m** of logged time. This cannot be undone."* Use `Button variant="danger"`, and follow Cloudflare with type-to-confirm once a project exceeds, say, 10 hours.
3. **Session deletion:** don't confirm at all. Delete optimistically and show a toast — *"Session deleted · Undo"* — for 8 seconds. This is both faster and safer than a confirm, per NN/g. It requires a toast component the app doesn't yet have; build it, you will use it constantly (see B14).
4. Per NN/g's [Dangerous UX: Consequential Options Close to Benign Options](https://www.nngroup.com/articles/proximity-consequential-options/), the delete icon currently sits **8px from the edit icon** (`ProjectDetail.tsx:94-108`, `gap-1`). Separate them, or move delete into an overflow `⋯` menu as [Toggl web](https://mobbin.com/screens/0d3e10d5-9241-4785-9dde-822b34209e31) does (`Duplicate / Go to project / Pin as favorite / Copy start link / Delete` — delete last and red).

---

### 🟠 A7. Session edit/delete are invisible until hover — unreachable on touch, and invisible to keyboard

**Where:** `SessionRow.tsx:36` — `className="... opacity-0 group-hover:opacity-100 transition-opacity"`.

**What's wrong:** The only way to edit or delete a logged session is to hover its row. On a touch device there is no hover, so **on mobile these controls effectively do not exist** — a user can log time but never correct it. Confirmed in screenshot `11-detail-mobile`: the session rows show no affordances at all.

Separately, there is no `group-focus-within:opacity-100`, so a keyboard user tabbing through the page moves focus *into buttons that are rendered at zero opacity*. Focus lands on an invisible control. That's worse than not having it.

**Why it's wrong:** WCAG 2.2 **[2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)** (Level AA) is failed outright — focus is on an element with `opacity: 0`. Also **1.4.13 Content on Hover or Focus**, and NN/g's discoverability principle: hidden controls have near-zero discovery rate even among users who *can* hover.

**Competitors:** the mobile-native answer is **swipe-to-reveal**, and it is universal:
- [Apple Mail](https://mobbin.com/screens/d0210273-07bd-4e97-a3d1-6db6d36f9597) and [The Atlantic](https://mobbin.com/screens/e97a2ae1-ef94-4f8d-bdfb-f85b325a9936) — swipe left reveals a full-height red `Delete`.
- [Linktree](https://mobbin.com/screens/403197c2-50fe-4c13-b82b-f15d81f019e2) — an explicit `Edit` mode with persistent ⊖ handles, so nothing is hidden.
- [Toggl web](https://mobbin.com/screens/0d3e10d5-9241-4785-9dde-822b34209e31) — a persistent `⋮` per row on desktop, no hover required.

**Instruction:**
1. Add `group-focus-within:opacity-100` immediately — one class, fixes the keyboard trap.
2. Add `@media (hover: none) { opacity: 1 }` (Tailwind: `max-[hover:none]:opacity-100`, or a `[@media(hover:none)]:opacity-100` arbitrary variant) so touch devices always show the controls.
3. Better: make the whole session row tappable to open the existing `DurationModal` for editing, and move delete into that modal's footer. This removes the hover problem entirely and gives the row a purpose it currently lacks — right now a session row is inert on tap, which is itself a missed affordance.

---

### 🟠 A8. There is no way back from a mistake, and no way to discard a session

**Where:** `StopwatchView.tsx:89-98` — the only terminal action is `Finish & log`. `PomodoroView.tsx:194-202` — the only exit is `End`, which silently stops and logs the partial session.

**What's wrong:** Start a timer by accident, walk away for two hours, come back — there is no *"discard this, don't log it"*. The only exit writes the time to the record. Conversely `End` on a pomodoro logs a partial focus block with no confirmation and no indication that it did so. The user has no control over what enters their history, which for an app about the integrity of accumulated hours is a serious omission.

**Why it's wrong:** NN/g heuristic #3, **User control and freedom** — users perform actions by mistake and need an escape hatch that doesn't commit.

**Competitors:** [Opal](https://mobbin.com/screens/ff6f576c-2e5d-4fbd-ad98-599b618879ce) separates the two intents cleanly and ranks them by weight: a large white `⏸ Take a Break #2` pill as the primary, and `Stop Session` below it as **small red text, not a button**. [Opal's other session screen](https://mobbin.com/screens/e9ba5cd9-e561-4326-b311-29d0131599f1) uses `Snooze` (primary) vs `Leave Early` (red text). [Toggl's pomodoro](https://mobbin.com/screens/d610cdb8-9cda-4f55-b250-d0852318d819) does the same: a full-width `Stop` button plus a de-emphasised `End focus session` text link underneath.

**Instruction:**
1. Add a **`Discard`** action to both timer screens, styled as low-weight text (not a button) beneath the primary pair — mirroring Opal and Toggl exactly. It stops the session and deletes it. Confirm only if elapsed > 1 minute.
2. On `PomodoroView`, `End` should tell the user what it will do: *"End session? The current 12m of focus will be logged."*
3. After `Finish & log`, show a toast with **Undo** rather than navigating silently (currently `StopwatchView.tsx:33` navigates away with no confirmation the save succeeded — see B14).

---

### 🟠 A9. The same project is drawn three different ways in three places

**Where:**
| Screen | Treatment |
|---|---|
| `ProjectDirectory` → `ProjectRow.tsx:13` | Tinted card, dot + name + description + clock icon + total + session count |
| `StartTimer` step 1 → `StartTimer.tsx:137` | **White** card, dot + name + total. No description, no session count |
| `ProjectDetail` header → `ProjectDetail.tsx:66` | Tinted card, dot + name + description + big total + session count + action buttons |

**What's wrong:** Three visual languages for one entity. Moving between them costs re-learning: the user cannot build a single mental model of "what a project looks like". The start-flow variant is objectively the best of the three, and it's the one used least.

**Why it's wrong:** NN/g heuristic #4, **Consistency and standards** — internal consistency is the baseline before external. Also **Miller's Law** / cognitive load: each variant is a separate thing to hold in memory.

**Instruction:** Extract **one** `ProjectCard` component with a `variant` prop (`row` | `compact` | `header`) that differs only in *density* — never in colour treatment, icon set, or which fields appear. Standardise on the white-card + dot treatment from step 1. Roughly 60 lines deleted across three files.

---

### 🟠 A10. Everything is centred, and there is no navigation — adopt a persistent left sidebar

> **Decision taken (27 Jul):** the app moves to a Notion/Height-style persistent left sidebar holding the colour-tagged project list. This section was originally filed 🟡 Minor; on review it is **🟠 Major and structural**, because it is the enabler for A1, A2 and A9. Upgraded.

**Where:** `AppShell.tsx:22` — `max-w-3xl` (768px) centred on a 1440px viewport; `AppShell.tsx:9-21` — the header holds only a wordmark and the running pill.

**What's wrong:** Everything in the app is a single centred column, and there is no navigation at all. No settings, no stats, no archive, no export — and no *place* for any of them to go. Screenshot `07-empty-search` shows the consequence: a thin strip of content in an ocean of canvas with 900+ vertical pixels of nothing beneath it.

The subtler cost is **navigation between projects**. Hours is a master–detail app — a list of projects, each with a detail view — which is the exact structure the sidebar pattern exists to serve. Today, moving from one project to another costs: back to `/` → re-scan the list → click. Three actions and two full page transitions to switch context, repeated all day. A sidebar makes it one click and never loses the list.

**Why it's wrong:** **Jakob's Law** ([Laws of UX](https://lawsofux.com/jakobs-law/)) — every tool this audience uses daily (Notion, Linear, Height, Todoist, Claude, ChatGPT) puts a persistent project index on the left; users arrive with that model already built. **Hick's Law** — a persistent index removes the search-and-re-find step from every context switch. And NN/g heuristic #6, **Recognition rather than recall**: a visible project list means the user never has to remember what they're tracking.

**Competitors:** [Height](https://mobbin.com/screens/50ae47eb-32c4-4ba4-b252-e259b65d8358) is the closest match to the intended feel — a narrow sidebar with `Inbox / Assigned / Created / Private`, then a **`Favorites` group listing colour-tagged projects** (`● product`, `● design`, `● marketing`, `● engineering`), then `Browse all` and `+ New`. Note how restrained it is: no nesting on the favourites, one level, small type. [Height in dark mode](https://mobbin.com/screens/781b4b24-ed09-4156-835f-269d27e3653b) shows the same list grouped under `Favorites` / `Teams`.

Others worth stealing from: [Asana](https://mobbin.com/screens/38c763ab-33be-448a-83df-91fdea92a9e3) — coloured dots beside every project in the rail. [Todoist web](https://mobbin.com/screens/4f1cd4a3-1475-485c-8df6-329f6589c29a) — note the **selected** item is the only one with a tinted background; tint marks state, not identity. [Linear](https://mobbin.com/screens/3d3a4fae-d824-440a-961b-001c6b715a4a) — `Workspace` / `Your teams` / `Try` group labels in tiny muted caps. [Toggl web](https://mobbin.com/screens/d2f3d349-f46c-4c8a-88e0-966bf3e1d19a) — `TRACK / ANALYZE / MANAGE`, group labels that state the app's model of itself.

**Instruction:**
1. **Sidebar at `lg:` and above**, 220–240px, `bg-canvas` with a single `--line` right border; content area on `--surface`. Structure, one level deep — resist Height's team/view nesting, Hours has no such hierarchy:
   ```
   ⏱  Start timer          ← primary action, top, always visible (see A2)
   ─────────────
   ▸ Today
   ▸ All projects
   ▸ Stats
   ─────────────
   PROJECTS
     ● Writing the novel        2h 32m
     ● Ableton practice         2h 08m
     ● Bouldering log             15m
     + New project
   ─────────────
   ⚙  Settings              ← pinned bottom, as Height/Linear/Todoist
   ```
2. **Right-align each project's total in the rail.** This turns the sidebar into a permanent, always-visible accumulation ranking — it delivers a slice of A1 for free, on every screen, without a chart.
3. **Selected state = tint** (Todoist's pattern): the active project's row gets `s.tint` as its background. This is the one place tint belongs in a list, because there it encodes *state* (you are here), not identity.
4. **Keep `max-w-3xl` on the content column.** The rail frames the calm column; it must not widen it. This is what preserves the app's character.
5. **Below `lg:`**, collapse to a bottom tab bar (`Timer · Projects · Stats`) with the project list reachable as a drawer. Do not try to shrink the sidebar.
6. **The timer screens keep no sidebar.** `/timer` is deliberately full-bleed and modal — that's correct today and should survive the change. Leaving the chrome behind is part of what makes starting a session feel like entering a mode.
7. **New-user case:** with zero projects the rail is an empty stripe. Show a single dashed `+ Create your first project` in the `PROJECTS` slot rather than an empty group label.

---

### 🟡 A10b. The wordmark is the only thing in the header's left half

**Where:** `AppShell.tsx:11-18`.

**What's wrong:** A static wordmark occupies the most valuable pixel region on screen and does nothing but link to `/`. Once the sidebar (A10) exists the wordmark moves into it, freeing the header for the persistent start affordance (A2) and the running pill.

**Instruction:** Move the wordmark to the sidebar's top. Give the header the `What are you working on?` field + ▶ pattern from [Toggl web](https://mobbin.com/screens/d2f3d349-f46c-4c8a-88e0-966bf3e1d19a), with `Today 2h 14m · This week 9h 30m` beside it.

---

### 🟡 A11. Dead ends in empty and edge states

**Where:** `ProjectDirectory.tsx:77` — `<EmptyState title="No projects match that search" subtitle={\`Nothing for "${q}".\`} />`, with **no `action` prop passed**.

**What's wrong:** The no-results state tells you nothing was found and then abandons you — no "Clear search", no "Create a project called *zzzz*", no suggestion. Compare the *first-run* empty state directly below it (`:79-87`), which **does** pass an action and is well written. The team clearly knows the pattern and didn't apply it to the second case. Screenshot `07-empty-search`.

**Why it's wrong:** NN/g heuristic #9, **Help users recognize, diagnose, and recover from errors** — an error state must offer a route out.

**Instruction:** Pass an `action` to the search empty state: a `ghost` **Clear search** button, and a `primary` **Create "zzzz"** that opens `ProjectFormModal` with the name pre-filled. The second is a genuinely delightful shortcut and costs almost nothing given `ProjectFormModal` already exists.

---

### 🟡 A12. A running timer is invisible outside the tab

**Where:** `index.html:6` — `<title>Hours — a gentle time tracker</title>`, never updated. No `Notification` API usage, no audio, no favicon change anywhere in the codebase.

**What's wrong:** Minimise a running timer (`StopwatchView.tsx:44`) and switch tabs and the timer ceases to exist as far as the user is concerned. For pomodoro this is a functional failure: `PomodoroView.tsx:81-89` auto-advances from focus to break **with no sound, no notification, and no visual signal**. If the user isn't staring at the tab — which is the entire point of a focus timer — they will miss every single phase transition.

**Why it's wrong:** NN/g heuristic #1, **Visibility of system status**. A background process that transitions state without signalling is invisible system status by definition.

**Competitors:** [Tiimo's Live Activity](https://mobbin.com/screens/08174296-6797-414b-ac9d-fad2e80ce106) is the gold standard — `Focus 14:53` with `+1` and `⏸` controls rendered in the Dynamic Island, fully operable without opening the app. The web equivalents are all available to you and all cheap.

**Instruction:**
1. **`document.title`** — set it to `⏱ 24:46 · Writing the novel` while running, restore on stop. ~6 lines in a `useEffect` in `App.tsx`. Highest value-to-effort ratio in this entire document.
2. **Audio on phase change** — a short, soft chime. Preload it; browsers require the audio element to be primed by the user gesture that started the timer.
3. **`Notification` API** on phase change, requested (with a rationale, not on page load) the first time a pomodoro starts.
4. **Favicon** swap to a filled dot while running.
5. Consider the **Web Wake Lock API** to keep the screen alive during a focus session — Opal, Forest and Tiimo all do the native equivalent.

---

### 🟡 A13. No keyboard shortcuts anywhere

**Where:** No `keydown` handlers outside `Modal.tsx:18` (Escape).

**What's wrong:** This is a tool a user opens dozens of times a day, on a desktop, to do one of three things. There is not one shortcut. Every interaction requires the mouse.

**Instruction:** `Space` = pause/resume on the timer screens. `S` = start last project's timer from anywhere. `Esc` = minimise. `/` = focus the search field (universal convention — GitHub, Slack, Linear, Notion). `⌘K` for a command palette is the natural home for "start a timer on <project>" and would make A2 nearly free. Add a `?` overlay listing them.

---

# PART B — UI Polish

*Visual craft, consistency, states, micro-interaction, accessibility. These change how the app **feels**.*

---

### 🔴 B1. The primary action changes colour depending on the project

**Where:** `StopwatchView.tsx:93` — `style={{ backgroundColor: s.text }}` on the *Finish & log* button. Same at `PomodoroView.tsx:197` on *End*.

**What's wrong:** The most important, most-pressed, most-consequential button in the app is `#9B4A5E` for a rose project, `#8A6E22` for amber, `#35648C` for sky. The user never builds the automatic "the primary action is *that* colour" recognition that makes an interface feel fast, because there is no such colour. Meanwhile the app *has* a defined primary (`--primary: #232019`, used correctly by `Button variant="primary"` at `Button.tsx:15`) which the timer screens bypass entirely with an inline style.

It also creates a semantic collision: on the tinted timer background, `s.text` is simply "a darker version of the background", so the button reads as *part of the surface* rather than as the action on top of it. Measured contrast between button and its tint backdrop ranges 4.40:1 (peach) to 6.69:1 (slate) — a 52% swing in how much the button pops, purely as a function of which project you happened to pick.

**Why it's wrong:** NN/g heuristic #4, **Consistency and standards**. Accent colour is a *learned signal*; varying it destroys the learning. Material 3 and Apple HIG both treat the accent/tint colour as an app-level constant, not a per-content variable.

**Competitors:** [Toggl's pomodoro](https://mobbin.com/screens/d610cdb8-9cda-4f55-b250-d0852318d819) shows a coral project dot *and* a coral `Stop` button — but coral is **Toggl's brand colour**, constant across every project. [Opal](https://mobbin.com/screens/ff6f576c-2e5d-4fbd-ad98-599b618879ce) sits its white primary pill on wildly varying photo backgrounds and never changes the button.

**Instruction:** Set both buttons to `bg-primary text-primary-fg` — i.e. just use `<Button variant="primary">`. Let the tinted background and the `Chip` carry project identity; they already do it well. Delete both inline `style` attributes.

---

### 🔴 B2. Eleven colour pairs fail WCAG 2.2 AA

Full measured table in **Appendix B**. The headlines:

| What | Where | Measured | Required | Verdict |
|---|---|---|---|---|
| `--muted` `#8b857c` on canvas | every secondary label in the app | **3.50:1** | 4.5:1 | ❌ |
| `--faint` `#b7b2a9` on canvas | placeholders, session-count, "· pomodoro", "New project" | **2.02:1** | 4.5:1 | ❌❌ |
| `text-ink/40` on tint | `STOPWATCH` / `POMODORO` labels | **2.42–2.45:1** | 4.5:1 | ❌❌ |
| `text-ink/45` on tint | "Paused" | **2.78–2.80:1** | 4.5:1 | ❌ |
| `text-ink/50` on tint | "Minimise" | **3.18–3.23:1** | 4.5:1 | ❌ |
| `text-ink/60` on tint | phase label, descriptions | **4.29–4.37:1** | 4.5:1 | ❌ (near miss) |
| Project dots, all 8 | the *only* carrier of project identity | **1.56–2.36:1** | 3:1 | ❌❌ |
| Pomodoro empty round dots | `PomodoroView.tsx:171`, `rgba(31,28,25,0.14)` | **1.32–1.33:1** | 3:1 | ❌❌❌ |
| `--line` `#eceae4` borders | search field, sort button, all inputs, all cards | **1.15–1.20:1** | 3:1 | ❌❌❌ |
| Focus ring `ink/15` | `Button.tsx:12` | **1.35:1** | 3:1 | ❌❌ |
| Input focus border `ink/25` | `Field.tsx:4` | **1.70:1** | 3:1 | ❌❌ |

**Why it matters:** [WCAG 2.2 §1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) requires 4.5:1 for body text; [§1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) requires 3:1 for UI component boundaries and for graphics that convey information. The project dots and the pomodoro progress dots both *convey information* — they are not decorative — so 1.4.11 applies squarely. The `--line` failure is the broadest: at 1.15:1 the boundary of every input and card is effectively invisible to anyone with reduced contrast sensitivity, which includes most people over 50 and anyone on a laptop outdoors.

**Instruction:**
1. `--muted` → **`#6F6A62`** (4.9:1). `--faint` → **`#837E75`** (4.0:1 — acceptable for genuinely decorative text only; use `--muted` for anything readable). `--line` → **`#D9D5CC`** (1.9:1 — still soft, still on-brand, and combine with a stronger `--line-strong: #B9B3A8` at 3.1:1 for actual control boundaries like inputs and buttons).
2. Replace every `text-ink/40`, `/45`, `/50` on tinted backgrounds with `text-ink/70` (≈5.9:1) at minimum.
3. Darken the 8 `dot` values by roughly 25% lightness so each clears 3:1 against both `--canvas` and its own `tint`. This is the one change that will visibly alter the app's character — do it deliberately, and consider it the moment to hire the palette a second, darker tier rather than shifting the existing one.
4. Pomodoro empty dots → `rgba(31,28,25,0.30)`, and add a 1px ring on the filled ones so the distinction survives greyscale.
5. Focus ring → a solid 2px `--ink` at 100% with a 2px offset. See B3.

---

### 🔴 B3. Focus states are effectively invisible

**Where:** `Button.tsx:12` — `focus-visible:ring-2 focus-visible:ring-ink/15` (measured **1.35:1**). `Field.tsx:4` — `focus:border-ink/25` (**1.70:1**), which merely *changes* an already-invisible border rather than adding an indicator. The search input at `ProjectDirectory.tsx:53` uses `focus:border-ink/20` — a third, even weaker value. Every raw `<button>` in the app — `SortMenu.tsx:36`, `SessionRow.tsx:37,45`, `ProjectDetail.tsx:96,102`, `StopwatchView.tsx:45,78,90`, `PomodoroView.tsx:132,181,188,195`, `StartTimer.tsx:35,46,137,190` — has **no focus style at all** because they don't route through `Button`.

**What's wrong:** A keyboard user cannot tell where they are. Combined with A7 (focus landing on `opacity-0` elements), the app is not keyboard-operable in practice.

**Why it's wrong:** [WCAG 2.2 §2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) (AA) and §2.4.11 Focus Not Obscured. WCAG 2.2 added §2.4.13 Focus Appearance (AAA) specifying a 2px-thick, 3:1-contrast indicator — a good target even if you don't chase AAA.

**Instruction:** Put one global rule in `index.css` and delete the per-component variations:
```css
:where(a, button, input, textarea, select, [tabindex]):focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  border-radius: inherit;
}
```
Then remove `focus:outline-none` from `Button.tsx:12` — it is currently suppressing the browser default and replacing it with something worse.

---

### 🟠 B4. Touch targets below the platform minimum

**Where:** `StartTimer.tsx:35,46` — the pomodoro `Stepper` +/− buttons are `h-8 w-8` (**32×32 CSS px**). `SessionRow.tsx:40,47` — `p-2` around a 16px icon = **32×32**. `SortMenu.tsx:47-59` — menu items are `py-2` on `text-sm` ≈ **36px** tall.

**What's wrong:** These clear the WCAG 2.2 §2.5.8 floor of 24×24, but they miss both platform recommendations by a wide margin — and the Stepper buttons are the worst case because they sit in a tight row and are used repeatedly.

**Why it's wrong:** [WCAG 2.2 §2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) sets 24×24 as the legal floor, and explicitly recommends aiming for the stricter §2.5.5 (44×44) for important controls. Apple HIG specifies **44×44pt**; Material 3 specifies **48×48dp**.

**Instruction:** Raise `Stepper` buttons to `h-11 w-11` (44px) on touch (`[@media(hover:none)]:h-11`), keeping 32px on precise pointers if you want the density. Raise `SessionRow` icon buttons to `p-3` (44px). Give `SortMenu` items `py-2.5` and `min-h-[44px]`.

---

### 🟠 B5. The two mode cards on the start screen are not parallel

**Where:** `StartTimer.tsx:189-259`.

**What's wrong:** Four separate asymmetries in one 70-line block:
1. **Icon language collides.** Stopwatch uses `<ClockIcon width={26}>` — a line-art SVG in the app's own icon set. Pomodoro uses **`<span className="text-xl">🍅</span>`** — a full-colour, OS-dependent emoji (`:206`). It renders differently on macOS, Windows and Android, ignores the design system entirely, and is the only emoji in the product.
2. **The interaction models differ.** The Stopwatch *card itself* is the `<button>` (`:190`). The Pomodoro card is a `<div>` (`:204`) containing a real `Button` (`:251`). So one card is clicked anywhere, the other only on a specific control — with no visual cue which is which.
3. **The colour treatment differs.** Stopwatch gets `style={{ backgroundColor: s.tint }}` (`:194`); Pomodoro stays `bg-surface`. Two supposedly equal options, one tinted and one not.
4. **The heights differ.** In the `sm:grid-cols-2` grid, the Pomodoro card is ~2.5× taller (it holds four steppers), and CSS Grid stretches the Stopwatch card to match, leaving a large void under its two-line description. Screenshot `06-start-step2-mode`.

**Why it's wrong:** NN/g heuristic #4 (consistency) and the **Law of Similarity** — objects presented as peers must look and behave as peers, or users infer a hierarchy that doesn't exist.

**Competitors:** [Toggl](https://mobbin.com/screens/d610cdb8-9cda-4f55-b250-d0852318d819) and [ClickUp](https://mobbin.com/screens/f370df61-e511-4fc2-b93d-4653f9512908) both solve this with a **segmented control** (`List | Pomodoro`, `Timer | Manual | Range`) — the two modes become a toggle, not two competing cards, and the configuration below simply swaps.

**Instruction:** Replace the two cards with a segmented control at the top and a single panel beneath. Both modes then get one identical primary `Start` button at the bottom. This collapses all four asymmetries at once and removes ~40 lines. Replace 🍅 with a proper SVG in `Icons.tsx`.

---

### 🟠 B6. Buttons wrap to two lines on mobile

**Where:** `ProjectDirectory.tsx:32-39` — `<Button variant="primary" size="lg">Start timer</Button>` inside `flex items-start justify-between gap-4`.

**What's wrong:** At 390px the `Start timer` label breaks across two lines inside the pill; at 320px it's worse and collides with the heading block. Screenshots `10-directory-mobile`, `14-directory-320`. The `size="lg"` (`px-6 h-12`, `Button.tsx:24`) makes an already-wide element wider, and there's no `whitespace-nowrap` or `shrink-0` anywhere on it.

**Instruction:** Add `shrink-0 whitespace-nowrap` to the button. Below `sm:`, drop to `size="md"` and either shorten to `Start` or go icon-only with an `aria-label` — the surrounding context makes "timer" obvious. If you implement A2's per-row ▶ button, this header CTA can shrink to an icon everywhere.

---

### 🟠 B7. The sort control loses its own value on mobile

**Where:** `SortMenu.tsx:41` — `<span className="hidden sm:inline">{current.label}</span>`.

**What's wrong:** Below 640px the button collapses to an anonymous ⇅ glyph plus a chevron. The current sort — the one piece of state this control exists to communicate — is hidden exactly where screen context is scarcest and the user is least likely to remember it. The same anti-pattern is at `ProjectDirectory.tsx:64` where the `New` label vanishes, leaving a bare `+`.

**Why it's wrong:** NN/g heuristic #1 (visibility of system status) and #6, **Recognition rather than recall** — hiding the value forces the user to open the menu to remember what it is.

**Instruction:** Keep the label at all breakpoints; truncate the *options* instead (`Recent`, `A–Z`, `Most time`, `Least time`, `Colour`). If space is genuinely tight at 320px, show the icon + value but drop the chevron. Never hide the value.

---

### 🟠 B8. `SortMenu` is a custom dropdown with no accessibility contract

**Where:** `SortMenu.tsx:34-64`.

**What's wrong:** It's a `<div>` containing a `<button>` and a `<div>` of `<button>`s. Missing: `aria-haspopup="listbox"`, `aria-expanded`, `role="listbox"`/`role="option"`, `aria-selected`, arrow-key navigation, Home/End, type-ahead, focus move into the menu on open, focus restore on close, and Escape-to-close (`:24-30` listens for `mousedown` outside only). A screen-reader user hears "button" and, on activation, nothing changes in the accessibility tree. A keyboard user can open it but not navigate it.

**Why it's wrong:** WCAG 2.2 **§4.1.2 Name, Role, Value** — a component's role and state must be programmatically determinable. This is a Level A failure, the most severe tier.

**Instruction:** Use a headless primitive — Radix UI `DropdownMenu` or React Aria `Select` — rather than hand-rolling. It's a drop-in replacement for 65 lines and gets all of the above correct. The same applies to `Modal.tsx`, see B10.

---

### 🟠 B9. Search hits the server on every keystroke and blanks the list

**Where:** `ProjectDirectory.tsx:51` → `hooks.ts:20-30`. The query key includes `q`, so every character is a new query with **no debounce**, **no `placeholderData: keepPreviousData`**, and **no `staleTime`**.

**What's wrong:** Typing "novel" fires five HTTP requests. Because each new query key has no cached data, `projects` is `undefined` between responses, so `ProjectDirectory.tsx:68` renders `Loading…` — the whole list is torn down and rebuilt, and the page height collapses and re-expands, on **every keystroke**. On anything slower than localhost this is visible flicker and layout shift.

**Why it's wrong:** The **Doherty Threshold** ([Laws of UX](https://lawsofux.com/doherty-threshold/)) — interaction must stay under 400ms to hold attention — and NN/g's [0.1-second limit](https://www.nngroup.com/articles/response-times-3-important-limits/) for actions that should feel *directly manipulated*. Typing is the most direct manipulation there is; a round-trip per character cannot meet it.

**Instruction:**
1. Add `placeholderData: keepPreviousData` to `useProjects` — one line, removes the flicker entirely by holding the previous list while the new one loads.
2. Debounce `q` by ~250ms before it enters the query key.
3. Better still: the project list is small and already fully loaded. **Filter client-side** and drop the server round-trip for search altogether. Keep server-side `sort`.
4. Never render a full-page `Loading…` in place of existing content — use a subtle inline spinner in the search field.

---

### 🟠 B10. `Modal` is missing the entire dialog contract

**Where:** `components/Modal.tsx`.

**What's wrong:**
- No `role="dialog"`, no `aria-modal="true"`, no `aria-labelledby` pointing at the `<h2>` (`:44`).
- **No focus trap.** Tab moves focus out of the dialog and into the page behind it.
- **No initial focus.** The dialog opens with focus still on the trigger; a screen reader announces nothing.
- **No focus restore** on close.
- **No body scroll lock** — the page scrolls behind the modal on both desktop and touch.
- **Backdrop click closes unconditionally** (`:32-35`). A user who has typed a 200-character session note and clicks 4px outside the panel loses all of it, silently, with no undo.
- No `<Modal>` close button — Escape and backdrop click are the only exits, and neither is visible.

**Why it's wrong:** WCAG 2.2 §4.1.2 (role/name/value), §2.4.3 Focus Order, and §2.1.2 No Keyboard Trap's inverse — focus must be *contained*, not escapable. On the data-loss point: NN/g heuristic #5, **Error prevention**.

**Competitors:** [Relume](https://mobbin.com/screens/4bc93d85-683e-4461-8e1a-fd1b519f240d) and [Cloudflare](https://mobbin.com/screens/aa928ac1-4a1d-4b8c-9ccb-be35211cdca8) both include an explicit `×` in the corner alongside `Cancel` — the redundancy is deliberate. NN/g's [Cancel vs Close](https://www.nngroup.com/articles/cancel-vs-close/) explains why both exist and how they should differ.

**Instruction:** Replace with Radix `Dialog`, which provides trap, restore, scroll lock, ARIA and Escape correctly. Add a visible `×`. Make backdrop click a no-op when the form is dirty, or route it through the same "discard changes?" path as Cancel.

---

### 🟡 B11. `DurationModal` remembers what you cancelled

**Where:** `ProjectDetail.tsx:154-166` — `<DurationModal open={addTime} …/>` is mounted unconditionally; `DurationModal.tsx:25-29` initialises `hours`/`minutes`/`note` in `useState` at mount.

**What's wrong:** Because the component never unmounts, its state initialises exactly once. Open *Add time*, type `2h 30m` and a note, hit Cancel, reopen — your abandoned values are still sitting there. The user explicitly discarded them; the app kept them. (The *edit* modal at `:168-183` is conditionally mounted so it happens to be correct — the same file contains both the bug and the fix.)

**Instruction:** Either mount conditionally (`{addTime && <DurationModal …/>}`) or add `key={open ? "open" : "closed"}` to force remount. One line.

---

### 🟡 B12. Two different formats for the same quantity

**Where:** `utils/time.ts:24-32` (`formatTotal` → `"1h 5m"`) vs `:35-43` (`formatDuration` → `"1h 05m"`). Also `formatElapsed` (`:6-13`) drops the hour segment entirely under an hour (`4:32`), while `formatCountdown` (`:16-21`) always pads to `MM:SS` (`04:32`).

**What's wrong:** On `ProjectDetail` a project total reads `1h 5m` while a session directly below reads `1h 05m`. Same unit, same screen, two grammars. And a stopwatch at four minutes shows `4:32` where a pomodoro shows `04:32`, so the clock's character count changes between modes — which, with `tnum` enabled, visibly shifts the centred layout.

**Why it's wrong:** NN/g heuristic #4. Also a typographic problem: `.tnum` exists precisely to stop numerals jittering, and inconsistent padding reintroduces the jitter it was added to prevent.

**Instruction:** Pick one grammar. Recommended: unpadded with units for *durations* (`1h 5m`, `45m`, `<1m`) and zero-padded colons for *live clocks* (`00:04:32`, `00:24:46`) — and pad the stopwatch to the same width as the countdown so the number never reflows mid-session.

---

### 🟡 B13. "No description" is filler that occupies a real line

**Where:** `ProjectRow.tsx:25` — `{project.description || "No description"}`.

**What's wrong:** Projects without a description get a permanent grey line saying so, in `--faint` (2.02:1, also failing B2). It is pure noise: it tells the user nothing, it can't be acted on, and it makes description-less projects *taller and busier* than they need to be. Screenshot `01-directory-desktop` shows five of six rows carrying it.

**Instruction:** Render nothing when there's no description, and let the row shrink. If you want the row height stable, put the *session count* or the *last-tracked date* on that line instead — both are useful, and "last tracked 3 days ago" is exactly the kind of gentle nudge the product's positioning calls for.

---

### 🟡 B14. No feedback after any successful action

**Where:** Every mutation in `hooks.ts`. `StopwatchView.tsx:31-34` — `stop()` awaits, then navigates. `DurationModal.tsx:40-41` — awaits, then closes.

**What's wrong:** Finish a two-hour session and the app silently swaps screens. Add time manually and the modal just vanishes. There is no confirmation that anything was saved, no statement of *what* was saved, and no undo. For an app whose value is the integrity of a record, the record is written invisibly.

There is also **no error handling at all** — if `stop()` rejects, `navigate()` never runs, the button stays `disabled` (`:91`), and the user is stranded on a frozen timer screen with no message.

**Why it's wrong:** NN/g heuristic #1, and heuristic #9 for the error path.

**Competitors:** [Toggl web](https://mobbin.com/screens/8d524795-4819-4648-8ca9-8080d0773420) shows a bottom-right toast — *"Success! 2 time entries were edited."* — for even routine edits.

**Instruction:** Add a toast primitive (Radix Toast or Sonner). Fire on: session logged (*"2h 14m added to Writing the novel · Undo"*), manual time added, session edited/deleted, project created/deleted. Wrap every mutation in error handling that surfaces a retryable message and re-enables the control.

---

### 🟡 B15. Timer controls freeze during every network round-trip

**Where:** `StopwatchView.tsx:79,91` and `PomodoroView.tsx` — `disabled={action.isPending}`, with no optimistic update in `useTimerAction` (`hooks.ts:154-161`).

**What's wrong:** Press pause and the button greys out, the icon doesn't change, and nothing happens until the server responds and four queries are invalidated and refetched (`:147-152`). On a slow connection the user presses pause and watches the clock keep counting.

**Why it's wrong:** NN/g's **0.1-second limit** for direct manipulation — beyond it, the user stops believing they caused the effect. Pausing a timer is the most direct manipulation in the app.

**Instruction:** Make pause/resume optimistic. Flip the icon and freeze the displayed elapsed time immediately via `onMutate`, reconcile on success, roll back on error. Don't disable the button — debounce it. And narrow `invalidateAfterTimerChange` (`hooks.ts:147`): invalidating `["projects"]` and `["sessions"]` on every pause refetches the whole app for a state change that affects one row.

---

### 🟡 B16. The running pill drops the project name for pomodoros, and can't do anything

**Where:** `RunningPill.tsx:43` — `{isPomodoro ? "Pomodoro" : project ? project.name : "No project"}`.

**What's wrong:** During a stopwatch the pill helpfully reads `● Writing the novel · ⏱ 0:03` (screenshot `22-directory-with-runningpill`). During a pomodoro it reads `● Pomodoro` — the mode replaces the project, which is the *less* useful of the two facts and is already implied by the ⏱ context. It also shows no phase (focus vs break) and no remaining time (`:45` gates the clock on `active`, which is null during a break).

The pill is also **navigation only** — no pause, no stop. Every interruption costs a full page transition and a second click.

**Competitors:** [Tiimo's Live Activity](https://mobbin.com/screens/08174296-6797-414b-ac9d-fad2e80ce106) puts `+1` and `⏸` directly in the pill. [Opal](https://mobbin.com/screens/3ff358d2-933c-4c21-850a-a337adac8d70) docks a persistent bottom bar — `Session · ⏱ 3 · 00:04:55 · Work Time` with an expand chevron.

**Instruction:** Show `● {project.name} · Focus 12:04` for pomodoros (mode as a secondary label, phase and countdown always). Add an inline `⏸` and `⏹` to the pill. Make it a landmark with `aria-live="polite"` so screen-reader users are told a timer is running.

---

### 🟡 B17. The timer screen's optical centring is a magic number

**Where:** `StopwatchView.tsx:56` and `PomodoroView.tsx:144` — `className="flex-1 flex flex-col items-center justify-center px-6 -mt-10"`.

**What's wrong:** `-mt-10` is a hardcoded 40px nudge to compensate for the 64px header, applied identically to two layouts with different content heights (the pomodoro view has an extra phase label and a dot row). It also creates the stacking-context problem the code itself documents at `:41-42` and `:129-130` — the negatively-offset content overlaps the header and swallows clicks, requiring a `relative z-10` patch on the controls. A hack that needs a second hack is worth replacing.

**Instruction:** Remove the negative margin and the `z-10` patch. Make the header `absolute top-0 inset-x-0` and let the content area be a genuine `h-full` flex centre. If you want true optical centring, offset by a fraction of the header height via `padding-bottom` on the content container, never a negative margin.

---

### 🟡 B18. The stopwatch has no sense of progress; the pomodoro's is nearly invisible

**Where:** `StopwatchView.tsx:62-70` — a number and nothing else. `PomodoroView.tsx:165-175` — round progress as `h-2 w-2` dots (**8×8px**) at 1.33:1 contrast.

**What's wrong:** The stopwatch screen is a single enormous numeral on an empty tinted field. It's elegant, but it's inert — nothing moves except the digits, so there is no felt sense of time accruing. The pomodoro does slightly better with round dots, but at 8px and 1.33:1 they are essentially decorative (see B2) and they only show *rounds*, never progress *within* the current phase — which is the thing a user glances up to check.

**Competitors:**
- [Toggl's pomodoro](https://mobbin.com/screens/d610cdb8-9cda-4f55-b250-d0852318d819) — a full circular ring with minute tick marks around the countdown. Instantly legible at a distance.
- [Opal](https://mobbin.com/screens/ff6f576c-2e5d-4fbd-ad98-599b618879ce) — a linear progress bar labelled with **actual clock times at each end** (`5:09 PM ——— 5:14 PM`). This is smarter than a percentage: it answers "when will I be done?" not "how far along am I?".
- [Tiimo](https://mobbin.com/screens/c3fc7fe3-d701-4586-9748-9746be5d6864) — `2:57 PM → 3:42 PM` stated as plain text above the clock.
- [Life Reset](https://mobbin.com/screens/a15a78ef-29e5-4468-9c51-a779802e42cb) — a slim bar with `14:58 / 15:00` at the ends, plus `+1 min` and `Skip` chips.

**Instruction:**
1. **Pomodoro:** add a circular progress ring around the countdown (Toggl) or a linear bar with start→end clock times (Opal). Keep the round dots but enlarge to 10px and fix the contrast.
2. **Stopwatch:** it has no end, so a progress bar is meaningless — instead show `Started 2:14 PM` beneath the clock, and consider a slow, subtle breathing animation on the background tint so the screen reads as *alive* rather than *frozen*. Both are cheap and both address "is this actually running?".
3. Add `+1 min` / `Skip` chips to the pomodoro, matching Tiimo and Life Reset. `skip()` already exists at `PomodoroView.tsx:105` but is only reachable via an unlabelled icon button.

---

### 🟡 B19. Icon buttons carry `title` instead of accessible names

**Where:** `ProjectDetail.tsx:98,105`; `SessionRow.tsx:41,48`; `StopwatchView.tsx:47,81,94`; `PomodoroView.tsx:136,183,190,198`.

**What's wrong:** Every icon-only button uses `title="Delete"` and nothing else. `title` produces a slow native tooltip (~1s delay, unstyleable, invisible on touch) and is **inconsistently exposed** to screen readers — some AT ignore it, some read it after a delay, and it's overridden by any other accessible name source. None of the SVGs in `Icons.tsx` carry `aria-hidden="true"` either, so some readers announce the raw `<svg>` node too.

**Why it's wrong:** WCAG 2.2 §4.1.2 (Name, Role, Value) and §2.5.3 Label in Name. `title` is not a substitute for a label.

**Instruction:** Add `aria-label` to every icon-only button (keep `title` for the sighted tooltip if you like them, but they should not be load-bearing). Add `aria-hidden="true"` and `focusable="false"` to every icon in `Icons.tsx`. Better: build a real tooltip on Radix so the delay and styling are yours.

---

### 🟡 B20. Assorted inconsistencies

| # | Where | Issue | Fix |
|---|---|---|---|
| a | `ProjectDirectory.tsx:53` vs `Field.tsx:4` vs `StartTimer.tsx:128` | Three input styles: `rounded-full h-10 focus:border-ink/20`, `rounded-xl h-11 focus:border-ink/25`, `rounded-full h-11 focus:border-ink/20` | One `<TextInput>`; one radius, one height, one focus treatment |
| b | `ProjectDirectory.tsx:53` at 320px | Placeholder `Search projects…` is clipped mid-word (screenshot `14-directory-320`) | Shorten to `Search` below `sm:` |
| c | `ProjectDetail.tsx:113` vs `ProjectDirectory.tsx:32` | Both are "start a timer", one is `size="md"`, the other `size="lg"` | Same action → same size |
| d | `EmptyState.tsx:13` (`py-16`, dashed) vs `ProjectDetail.tsx:142` (`py-12`, dashed, inline) | Two empty-state implementations; the detail page bypasses the component that exists for it | Use `<EmptyState>` in both; add the "Add time" action to the sessions one |
| e | `ProjectDetail.tsx:58-63` (`← All projects`) vs `StartTimer.tsx:105` (`← Back`) vs `:175-180` (`← Choose a different project`) | Three back-link labels and two lengths for the same gesture | Standardise on the destination name |
| f | `StopwatchView.tsx:80` (`h-16 w-16`) vs `PomodoroView.tsx:182` (`h-14 w-14`) | The identical pause button is 64px on one timer screen and 56px on the other | Pick one |
| g | `StartTimer.tsx:158` — `Start without a project` | A bare centred text string with no button affordance; it is not obviously clickable | `Button variant="ghost"` |
| h | `SessionRow.tsx:17` — `w-24` | Fixed 96px duration column truncates at `12h 05m` in some fonts and wastes space for `34s` | `min-w-[5.5rem] tabular-nums`, right-aligned |
| i | `Chip.tsx`, `RunningPill.tsx:42` — `max-w-[160px] truncate` | Long project names truncate with no tooltip and no `title` | Add `title={project.name}` |
| j | `index.css` | `--primary: #232019` is *nearly* but not exactly `--ink: #1f1c19` — a 4-unit difference no one can perceive | Alias `--primary` to `--ink` or make the difference intentional |
| k | `tailwind.config.js` | `fade-in` is the only animation defined; nothing respects `prefers-reduced-motion`, and Framer Motion runs unconditionally | Add a `prefers-reduced-motion` guard — WCAG §2.3.3 |
| l | `App.tsx` | `/timer` renders outside `AppShell`, so navigating there is a hard visual cut with no transition | Either share a layout or add a deliberate `AnimatePresence` transition |

---

# PART C — Suggested sequence

The dependencies matter more than the priorities. Grouped so each phase ships something coherent:

**Phase 1 — Trust and correctness** *(nothing here is optional)*
`A3` filtered total · `A4` pomodoro persistence (`persist` middleware only) · `B11` modal state · `A7` focus-visible one-liner · `A12.1` `document.title`

Small, isolated, and each fixes something actively wrong. `A12.1` in particular is ~6 lines for a disproportionate gain.

**Phase 2 — Accessibility floor**
`B2` token contrast · `B3` global focus rule · `B19` `aria-label` sweep · `B4` touch targets

Do the token changes (`B2`) first and in one commit — every subsequent visual decision depends on the new values, and doing it late means redoing work.

**Phase 3 — Layout and the premise**
`A10` sidebar · `A10b` header · `A2` one-click start (sidebar CTA + row ▶) · `A5` neutral rows + the colour rule · `A9` unified `ProjectCard` · `B1` constant primary colour

These are one project, not six tickets. The sidebar (`A10`) comes first because it decides where the start affordance (`A2`) and the project list (`A5`, `A9`) live — building the row work before the shell means rebuilding it after. Sequence within the phase:

1. `B2`'s dot darkening, if not already done in Phase 2 — the sidebar's 8px dots depend on it.
2. `AppShell` → sidebar + content area, with the project list moved into the rail. Route structure is unchanged; only the shell moves. `/timer` stays outside it.
3. Apply the colour rule: neutral content rows, `s.dot` marks, tint reserved for sidebar-selected and the full-screen timer.
4. Extract the unified `ProjectCard` (`A9`) now that there's one canonical row style.
5. Add the start affordance — sidebar `⏱ Start timer` at top, plus a ▶ on each row.

Expect `AppShell.tsx`, `ProjectRow.tsx`, `ProjectDirectory.tsx` and `App.tsx` to all change; budget for it as one piece of work.

**Phase 4 — The reward loop**
`A1` accumulation views · day-grouped sessions with subtotals · streaks

The largest piece of new work, and the one that decides whether people keep using it.

**Phase 5 — Craft**
`A6` real delete dialogs + undo · `B14` toasts · `A8` discard · `B10` Radix dialog · `B8` Radix menu · `B5` segmented mode control · `B15` optimistic timer · `B18` progress indication · `A10` navigation · `A13` shortcuts · `B20` cleanup

`B14` (toasts) blocks `A6` and `A8`, so build it first in this phase.

---

# PART D — Art direction

> **Correction to this document.** The executive summary originally said the app had "a genuinely good taste level… better than most of what's on Mobbin in this category." That was too generous and I'm withdrawing it. What the app has is **restraint**, which is not the same thing. Restraint without craft reads as absence — and next to [Tonal](https://mobbin.com/screens/7b996db9-f556-4656-aea3-ac8e76be62aa) or [Tolan](https://mobbin.com/screens/d8e3ba51-2e42-4d98-b587-53b051d15380) that's exactly how it reads.

## D1. Why it currently looks generic

The diagnosis is narrow and fixable: **the palette is carrying the entire personality and the typography is carrying none of it.**

The warm off-white (`#fbfaf8`) with a muted pastel tag set is genuinely good and genuinely uncommon — it is the one part of the app that isn't off-the-shelf. It's paired with a completely neutral type system, so there's nowhere for that personality to land. Everything else is default Tailwind:

| Signal | Current state | Why it reads as stock |
|---|---|---|
| Type | One family (system UI stack), ~5 sizes, 2 weights | No display/text distinction. Nothing is *drawn*, it's just sized. |
| Radius | `rounded-full` pills **and** `rounded-2xl` cards **and** `rounded-xl` inputs | Three radius languages with no hierarchy governing which goes where. The single loudest "Tailwind default" tell. |
| Elevation | `shadow-soft` / `shadow-lift`, blurred neutral drop shadows | Generic Material-ish elevation on a palette that wants paper logic. |
| Surface | Flat fills, no texture | The warm cream reads as *a hex value*, not as paper. |
| Numerals | Hero clock at `font-light`, `clamp(4rem, 16vw, 9rem)`, system font | **The biggest miss in the app.** The single most important object on screen is set in the OS UI font at 300. |
| Signature | None | Nothing on any screen exists only in this product. |

The last row is the real one. There is no element a user could screenshot and have someone recognise.

## D2. Three directions

### Direction A — Ledger / archival ✦ recommended

The premise: **Hours is a record, not a dashboard.** A practice journal, a logbook, a ledger of effort. This reading is already latent in the product ("effort, accumulated", session rows as entries, the tabular-numeral instinct) and nobody in the category is doing it — the whole niche is bright SaaS or soft wellness.

- **Type:** high-contrast transitional/display serif for numerals and headings; neutral grotesk for UI. The clock becomes the hero object.
- **Rules, not shadows.** Hairlines replace every drop shadow. Elevation comes from value and spacing, the way it does on a printed page. This also turns `--line` from an accessibility problem (1.15:1) into a deliberate design element that has to be strong enough to see.
- **Letterspaced small caps for all metadata** — `TOTAL` / `SESSIONS` / `STOPWATCH` / `THIS WEEK`. The app half-does this already (`uppercase tracking-wide` at `ProjectDetail.tsx:124`, `StopwatchView.tsx:51`) but at `text-ink/40` it's invisible. Promote it to a real system: 11px, `0.08em`, proper contrast.
- **Grain.** A 2–3% noise overlay on the canvas. One inline SVG `feTurbulence`, no asset, and it's the difference between "off-white hex" and "paper".
- **Tabular figures everywhere**, aligned in columns. `.tnum` exists; use it structurally, not incidentally.

**References — web:** [Claude's artifact preview](https://mobbin.com/screens/6c708830-a3e3-46ca-8acd-bf41b5d68ede) is the closest thing to this direction executed on web, and it's worth studying closely: warm cream canvas, serif display with an italic accent word, and — the part that matters — a **small-caps stat row** (`42 SHIPPED PRODUCTS · 7 YRS IN BUSINESS · 11`) sitting on a hairline. That is precisely the ledger stat treatment at desktop scale. [Substack's reader](https://mobbin.com/screens/ead3cbe7-4562-452b-a96c-69c20066bae7) for serif body at a generous desktop measure. [Craft](https://mobbin.com/screens/53d51ea2-70da-46b4-b43a-33530814fb5a) for serif inside a working tool rather than a marketing page.

**References — iOS, for the stat treatment only:** [Tonal](https://mobbin.com/screens/7b996db9-f556-4656-aea3-ac8e76be62aa) — `6,613 LBS` huge and tight over `TOTAL VOLUME` in small caps, `HISTORY` / `STATS` as section rules, one accent and nothing else. [HODINKEE](https://mobbin.com/screens/2e0b1867-af36-4d58-87fc-c03b48514733) — three-line drop cap, serif body; the "considered and slow" register that fits accumulated effort. [Tolan](https://mobbin.com/screens/d8e3ba51-2e42-4d98-b587-53b051d15380) — your palette with actual typographic personality. Take the *treatment* from these, not the layout.

**Risk — and it is sharper on web than I first wrote.** Warm cream + Playfair-ish serif has become the **default output of AI site builders**. [Lovable generates it unprompted](https://mobbin.com/screens/eeba753a-7cf5-454a-b439-de2ad48f4147) ("Crafting digital *experiences* that resonate", cream ground, sage accent); [Manus sets `"Playfair Display", serif`](https://mobbin.com/screens/2047908b-d839-4ef6-999a-d22ad95eeb8d) as a default in its font picker. On mobile this look still reads as considered; on web in 2026 it is at genuine risk of reading as *generated*.

Two ways through, and you should pick one deliberately:
- **Lean hard on the ledger specificity** — tabular alignment, hairline rules, small-caps metadata, columnar data, real optical sizing. That is what none of the generated work does, because it's structural rather than decorative. A serif alone will not save it.
- **Avoid the obvious faces.** Playfair, Cormorant and Lora are the tells. A transitional or a text-first serif with strong figures (Fraunces at low WONK, Newsreader, Signifier, GT Alpina) reads as chosen rather than defaulted.

If neither feels safe, Direction B is the honest answer.

### Direction B — Swiss / editorial grid

If serifs are wrong for you: a tight grotesk, a visible and strict grid, extreme scale contrast (11px labels against 96px numerals), hairline rules, zero shadows, one accent. Colder and more "instrument" than Direction A, equally un-generic, and it keeps the pastel tags working as pure data marks. [Tonal](https://mobbin.com/screens/7b996db9-f556-4656-aea3-ac8e76be62aa) sits between A and B and is worth studying either way.

### Direction C — Warm minimal with material

Keep the current structure; add depth. Soft layered tinted shadows, subtle gradient in the tints, more generous radii, springier motion. **Lowest risk and lowest differentiation** — this is where the app already is, executed better. Listed for completeness; it will not solve the "generic" complaint.

## D3. Type

The clock is the app's hero and it's currently set in the OS UI font at weight 300. Fixing that one object changes the product's character more than any other single change in this document.

**Paired options, licensed:**

| Role | Option | Note |
|---|---|---|
| Display / numerals | **GT Alpina**, **Signifier** (Klim), **Editorial New** (PangramPangram), **Reckless** (Displaay) | High contrast, excellent lining figures at display size |
| UI / text | **Söhne** (Klim), **ABC Diatype**, **Untitled Sans**, **Suisse Int'l** | Neutral without being Inter |

**Free pairing that genuinely works** — worth prototyping before spending:

- **Fraunces** (display) — variable, with `opsz` **and** a `WONK` axis. Set the clock at high optical size with wonk dialled up; set small headings at low opsz with it off. One family covering the whole display range with real optical correction is unusually good value here.
- **Instrument Sans** or **Inter Tight** (UI) — neutral, tight, doesn't fight the serif.
- Alternative display: **Instrument Serif** (very characterful, high contrast, one weight) or **Newsreader** (has `opsz`, warmer, more editorial).

**Non-negotiable regardless of face:** tabular lining figures for every duration, and an `opsz` axis (or manually tuned tracking per size) so the 9rem clock and the 11px label aren't the same drawing scaled.

## D4. The signature element

Every product with a recognisable UI has one object that only it has. Hours' is obvious and it's already implied by the name: **the accumulation mark.**

One object, three scales, everywhere:

- **Sidebar** (A10) — a 3px column beside each project, height proportional to its share of total time. Reads as a bar chart turned into an index.
- **Project row / detail** — the same mark at ~40px, segmented by session.
- **Stats** (A1) — the same mark at full width, the page's hero.

Because it's the *same* object at three scales, the app gains a visual system rather than three unrelated charts. It also delivers A1, A5's "let hours carry the weight", and the sidebar's ranking in one move. This is the piece I'd design first — before the typeface, because it determines how much room the type has.

## D5. Craft details, ordered by leverage

1. **Set the clock in the display face.** Tabular, tight tracking, high opsz. One change, largest visible delta.
2. **Radius discipline.** Pick one system. Direction A implies small and geometric (4–6px) with pills reserved *only* for the running timer's controls — so the pill shape becomes meaningful rather than ambient.
3. **Kill both shadows.** Replace `shadow-soft` / `shadow-lift` with hairlines and value separation. Keep exactly one shadow, on the modal, so elevation means something when it appears.
4. **Grain on the canvas.** Inline SVG `feTurbulence` at 2–3%, `pointer-events: none`, fixed to the viewport.
5. **Promote small caps to a real type style.** 11px / `0.08em` / `--muted` at fixed contrast. Apply to every metadata label in the app.
6. **One spring, used everywhere.** Currently a single `fade-in` keyframe. Define one Framer spring (`stiffness ~300, damping ~30`) and use it for every transition so motion reads as a system. Gate on `prefers-reduced-motion` (B20k).
7. **Optical centring on the timer screen.** Replace the `-mt-10` hack (B17) with real optical balance now that the clock has weight to balance against.
8. **Dark mode is a genuine opportunity here** and is currently absent. A ledger direction in warm dark (`#16140F` ground, cream ink) is strong, and the timer screen's full-bleed tint is where it would pay off most.

**Sequencing:** D4 (signature mark) → D3 (type) → D5.1–5.5 (material) → D5.6 (motion). Do this **after** Phase 3's sidebar lands — the shell determines the canvas the art direction sits on, and doing it first means redoing it.

## D6. What the web dashboard default looks like — and why to avoid it

Worth looking at directly, because this is the genre Hours will be read against on desktop, and it is far more homogeneous than the iOS equivalent:

[Vercel](https://mobbin.com/screens/f58e584d-9481-4125-961f-b08bde53529b) · [Mixpanel](https://mobbin.com/screens/8fbb9196-5ab9-4025-a52b-8435ae3fb8e8) · [X Analytics](https://mobbin.com/screens/3e77ebad-1450-458e-b0f9-9a2c7d54de37) · [Squarespace](https://mobbin.com/screens/59de6dfc-78d1-420b-b8fb-9f457e58a29d) · [Exa](https://mobbin.com/screens/2d2995a2-afd8-4390-a697-75d0f44bf80f) · [Typefully](https://mobbin.com/screens/31d1076c-24c3-4995-b2da-930721377467) · [Substack](https://mobbin.com/screens/0ced5349-eb57-4138-ac91-72335d8e660c)

Seven products, one design: white card, 1px grey border, faint horizontal gridlines, saturated blue or orange bars, a `Last 7 days ⌄` in the top right, a small metric label with a green/red delta. Not one of them gives the number any typographic weight — the headline metric is routinely set smaller than the section heading above it.

**This is good news.** The desktop baseline is a monoculture, which makes differentiation cheaper here than on mobile. Three moves separate Hours from all seven at once, and none is expensive:

1. **Give the number the weight.** `340h` set at 72–96px in the display face, with `ALL TIME` beneath it in 11px small caps. Every reference above does the exact opposite.
2. **Hairlines and whitespace instead of cards.** The card-with-border is the genre's signature; dropping it is instantly legible as a choice. Sections separated by rules and space, as in [Claude's stat row](https://mobbin.com/screens/6c708830-a3e3-46ca-8acd-bf41b5d68ede).
3. **Ink, not brand blue.** Bars in `--ink` at varying opacity against the cream, with the pastel tags as the *only* colour on the page. The genre's default saturated-blue bar is the loudest generic tell in it.

**Corollary for the chart library:** do not ship Recharts or Chart.js defaults — their default axis, gridline, and tooltip styling *is* the look above. For a bar strip, a contribution grid and a sparkline you need no library at all; they're divs and an SVG `path`. Hand-roll them and keep full control of the type.

---

# Appendix A — Screenshot index

Captured at `$CLAUDE_JOB_DIR/tmp/shots/`. Desktop 1440×900 @2×, mobile 390×844 @3× with touch, narrow 320×700.

| File | Shows | Findings |
|---|---|---|
| `01-directory-desktop` | Project directory | A5, B13 |
| `02-sortmenu-open` | Sort dropdown | B7, B8 |
| `03-new-project-modal` | New project modal | B10 |
| `04-project-detail` | Project detail, full page | A1, A9 |
| `05-start-step1` | Start flow, project picker | A2, A9 |
| `06-start-step2-mode` | Start flow, mode chooser | B5 |
| `07-empty-search` | No-results state | **A3**, A11 |
| `10-directory-mobile` | Directory @390 | B6 |
| `11-detail-mobile` | Detail @390 | **A7** |
| `12-start-mobile` | Picker @390 | A5, A9 |
| `13-start-mode-mobile` | Mode chooser @390 | B5 |
| `14-directory-320` | Directory @320 | B6, B20b |
| `20-stopwatch-running` | Stopwatch live | B1, B18 |
| `21-stopwatch-paused` | Stopwatch paused | B15 |
| `22-directory-with-runningpill` | Minimised timer | B16 |
| `23-after-finish` | Post-save | B14 |
| `24-pomodoro-running` | Pomodoro live | B18 |
| `25-pomodoro-mobile` | Pomodoro after reload — **renders a stopwatch** | **A4** |

# Appendix B — Measured contrast

Computed per WCAG 2.x relative-luminance formula against the app's actual composited colours (alpha channels flattened over their real backdrops). Script: `contrast.py`.

**Text on `--canvas` `#fbfaf8`** — needs 4.5:1 (normal) / 3:1 (large ≥24px or ≥18.66px bold)

| Token | Ratio | AA normal | AA large |
|---|---|---|---|
| `--ink` `#1f1c19` | 16.26 | ✅ | ✅ |
| `--muted` `#8b857c` | **3.50** | ❌ | ✅ |
| `--faint` `#b7b2a9` | **2.02** | ❌ | ❌ |

**`text-ink/α` on project tints** — worst/best across the 8 tints

| Class | Used for | Worst | Best | AA |
|---|---|---|---|---|
| `text-ink/40` | `STOPWATCH`/`POMODORO` labels | 2.42 (lilac) | 2.45 (mint) | ❌ |
| `text-ink/45` | "Paused" | 2.78 | 2.80 | ❌ |
| `text-ink/50` | "Minimise" | 3.18 | 3.23 | ❌ |
| `text-ink/60` | phase label, descriptions | 4.29 (slate) | 4.37 (amber) | ❌ |

**Non-text — needs 3:1 (WCAG §1.4.11)**

| Element | on tint | on canvas | on white |
|---|---|---|---|
| rose dot `#E79AAE` | 1.97 ❌ | 2.09 ❌ | 2.18 ❌ |
| peach dot `#EFAF85` | 1.72 ❌ | 1.81 ❌ | 1.88 ❌ |
| amber dot `#E4C566` | **1.56** ❌ | 1.61 ❌ | 1.68 ❌ |
| sage dot `#A3CB98` | 1.65 ❌ | 1.74 ❌ | 1.82 ❌ |
| mint dot `#89CEBC` | 1.66 ❌ | 1.73 ❌ | 1.81 ❌ |
| sky dot `#8CBBE3` | 1.83 ❌ | 1.95 ❌ | 2.03 ❌ |
| lilac dot `#B09FE0` | 2.09 ❌ | 2.27 ❌ | 2.36 ❌ |
| slate dot `#A4ABBA` | 2.06 ❌ | 2.21 ❌ | 2.30 ❌ |
| pomodoro empty dot `ink/14%` | 1.32–1.33 ❌ | — | — |
| `--line` `#eceae4` | — | 1.15 ❌ | 1.20 ❌ |
| focus ring `ink/15%` | — | 1.35 ❌ | — |
| input focus border `ink/25%` | — | — | 1.70 ❌ |
| `subtle` button fill `ink/5.5%` | — | 1.11 ❌ | — |

**Passing** — for the record

| Pair | Ratio |
|---|---|
| `--primary` `#232019` on `--primary-fg` `#fbfaf8` | 15.58 ✅ |
| danger `#B4453C` on canvas | 5.22 ✅ |
| white on `s.text`, all 8 | 4.82 – 7.49 ✅ |

Note the last row: the *per-project* button colours are individually accessible. The problem with them is consistency (**B1**), not contrast.

# Appendix C — Sources

**Principles**
- [NN/g — 10 Usability Heuristics for User Interface Design](https://www.nngroup.com/articles/ten-usability-heuristics/)
- [NN/g — Response Time Limits (0.1s / 1s / 10s)](https://www.nngroup.com/articles/response-times-3-important-limits/)
- [NN/g — Confirmation Dialogs Can Prevent User Errors (If Not Overused)](https://www.nngroup.com/articles/confirmation-dialog/)
- [NN/g — Dangerous UX: Consequential Options Close to Benign Options](https://www.nngroup.com/articles/proximity-consequential-options/)
- [NN/g — Cancel vs Close: Design to Distinguish the Difference](https://www.nngroup.com/articles/cancel-vs-close/)
- [NN/g — Preventing User Errors: Avoiding Conscious Mistakes](https://www.nngroup.com/articles/user-mistakes/)
- Laws of UX — [Fitts's Law](https://lawsofux.com/fittss-law/) · [Hick's Law](https://lawsofux.com/hicks-law/) · [Jakob's Law](https://lawsofux.com/jakobs-law/) · [Doherty Threshold](https://lawsofux.com/doherty-threshold/) · [Goal-Gradient Effect](https://lawsofux.com/goal-gradient-effect/) · [Von Restorff Effect](https://lawsofux.com/von-restorff-effect/)

**Standards**
- [WCAG 2.2 (W3C Recommendation)](https://www.w3.org/TR/WCAG22/)
- [§1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [§1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [§2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) · [§2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [§2.5.5 Target Size (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)
- [What's New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

**Competitive references (Mobbin)**
Toggl Track — [iOS list](https://mobbin.com/screens/e2898c81-c881-4ea0-9ed3-5c38c11fd99d) · [iOS pomodoro](https://mobbin.com/screens/d610cdb8-9cda-4f55-b250-d0852318d819) · [web timer](https://mobbin.com/screens/d2f3d349-f46c-4c8a-88e0-966bf3e1d19a) · [web row menu](https://mobbin.com/screens/0d3e10d5-9241-4785-9dde-822b34209e31) · [web reports + toast](https://mobbin.com/screens/8d524795-4819-4648-8ca9-8080d0773420) · [web calendar](https://mobbin.com/screens/fb97270f-94c7-41ef-be15-89e03aff76de)
Focus — [Opal session](https://mobbin.com/screens/ff6f576c-2e5d-4fbd-ad98-599b618879ce) · [Opal snooze](https://mobbin.com/screens/e9ba5cd9-e561-4326-b311-29d0131599f1) · [Opal blocks](https://mobbin.com/screens/3ff358d2-933c-4c21-850a-a337adac8d70) · [Tiimo focus](https://mobbin.com/screens/c3fc7fe3-d701-4586-9748-9746be5d6864) · [Tiimo Live Activity](https://mobbin.com/screens/08174296-6797-414b-ac9d-fad2e80ce106) · [Life Reset](https://mobbin.com/screens/a15a78ef-29e5-4468-9c51-a779802e42cb)
Trackers — [ClickUp](https://mobbin.com/screens/f370df61-e511-4fc2-b93d-4653f9512908) · [Bonsai](https://mobbin.com/screens/058b6e77-b2ff-4c95-936e-1c159277937e) · [Jobber](https://mobbin.com/screens/611f61f7-4a7e-4144-93c8-e095c0e8529f)
Accumulation — [Streaks](https://mobbin.com/screens/d900f537-9a31-4f00-9c2f-a6772582f762) · [Todoist](https://mobbin.com/screens/e1fbf825-ec5c-49a7-a306-a3c35fd09439) · [AllTrails](https://mobbin.com/screens/871e4811-d0b9-4c92-94c2-2b58c7ce2c5a) · [adidas Running](https://mobbin.com/screens/9d27ac65-a9fa-4bad-98e6-3b48462e1337) · [Open](https://mobbin.com/screens/a9a3f387-4d20-410c-9f06-3f3bb2b90552) · [Done](https://mobbin.com/screens/f850cf48-7055-4b06-8e9e-78d6aad19876)
Sidebar / colour-tagged index (A10, A5) — [Height sidebar](https://mobbin.com/screens/50ae47eb-32c4-4ba4-b252-e259b65d8358) · [Height dark](https://mobbin.com/screens/781b4b24-ed09-4156-835f-269d27e3653b) · [Height detail panel](https://mobbin.com/screens/d8c3a3fa-89c0-42bd-bc5a-d221e5d183b3) · [Asana coloured dots](https://mobbin.com/screens/38c763ab-33be-448a-83df-91fdea92a9e3) · [Todoist selected-row tint](https://mobbin.com/screens/4f1cd4a3-1475-485c-8df6-329f6589c29a) · [Linear group labels](https://mobbin.com/screens/3d3a4fae-d824-440a-961b-001c6b715a4a) · [ClickUp spaces](https://mobbin.com/screens/07a57d1a-5d38-4e9a-96a3-be69834845b9) · [ChatGPT project colour picker](https://mobbin.com/screens/6ab7cfa3-7e8c-498a-9435-63523e44e7cb)
Out of niche — [Relume delete](https://mobbin.com/screens/4bc93d85-683e-4461-8e1a-fd1b519f240d) · [Cloudflare type-to-confirm](https://mobbin.com/screens/aa928ac1-4a1d-4b8c-9ccb-be35211cdca8) · [Lindy delete](https://mobbin.com/screens/541ad8e0-1d7d-441b-bbf7-daf3e59e76d3) · [Perplexity delete](https://mobbin.com/screens/b0890563-72e1-4433-a114-6d6a388b05ce) · [AutoSend delete](https://mobbin.com/screens/1944ee45-58ef-4678-b6cb-a0e0f60fe9de) · [Apple Mail swipe](https://mobbin.com/screens/d0210273-07bd-4e97-a3d1-6db6d36f9597) · [The Atlantic swipe](https://mobbin.com/screens/e97a2ae1-ef94-4f8d-bdfb-f85b325a9936) · [Linktree edit mode](https://mobbin.com/screens/403197c2-50fe-4c13-b82b-f15d81f019e2) · [Amie](https://mobbin.com/screens/fdd714e9-13b9-48ad-965f-4d93f147ba8f) · [monday.com](https://mobbin.com/screens/e132bb62-371c-4419-af64-fa65ef34c343)

**Platform guidelines**
- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines) — 44×44pt minimum hit target; app-level accent colour
- [Material Design 3](https://m3.material.io/) — 48×48dp minimum touch target; colour roles
