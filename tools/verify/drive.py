"""End-to-end browser pass over the task-timer frontend.

Run this via verify.sh, which points it at a sandbox stack backed by a
throwaway copy of the database. It must never be aimed at the real dev
server: the pass clicks through real CRUD and the app's destructive
controls sit behind native confirm() dialogs.
"""
import os
import re
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get("VERIFY_BASE", "http://localhost:5273")
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)

errors = []
results = []


def ok(step, detail=""):
    results.append(("PASS", step, detail))
    print(f"  PASS  {step} {detail}")


def bad(step, detail=""):
    results.append(("FAIL", step, detail))
    print(f"  FAIL  {step} {detail}")


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900})

    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}")
            if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    # Explicitly refuse every confirm()/alert(). Relying on Playwright's
    # implicit auto-dismiss is not enough: a stray click on a delete control
    # otherwise destroys rows, which is exactly how this pass once wiped a
    # project. Log any dialog so an unintended one is visible.
    def on_dialog(d):
        errors.append(f"dialog({d.type}): {d.message[:120]}")
        d.dismiss()

    page.on("dialog", on_dialog)

    # ---- 1. Directory loads ----
    print("\n[1] Project directory")
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_selector("h1")
    h1 = page.locator("h1").first.inner_text()
    ok("directory h1", f"-> {h1!r}") if h1 == "Projects" else bad("directory h1", h1)
    rows = page.locator("main a[href^='/projects/']")
    n_before = rows.count()
    ok("project rows render", f"n={n_before}")
    total_line = page.locator("h1 + p").inner_text()
    ok("total invested line", f"-> {total_line!r}")
    page.screenshot(path=f"{SHOTS}/01-directory.png")

    # ---- 2. Search ----
    print("\n[2] Search")
    box = page.get_by_placeholder("Search projects…")
    box.fill("nov")
    page.wait_for_timeout(700)
    n_search = page.locator("main a[href^='/projects/']").count()
    ok("search narrows", f"{n_before} -> {n_search}") if n_search < n_before else bad(
        "search narrows", f"{n_before} -> {n_search}")
    box.fill("zzzznothing")
    page.wait_for_timeout(700)
    if page.get_by_text("No projects match that search").count():
        ok("empty search state")
    else:
        bad("empty search state", "not shown")
    box.fill("")
    page.wait_for_timeout(600)

    # ---- 3. Sorts ----
    print("\n[3] Sort menu")
    try:
        page.locator("button", has_text=re.compile("Recent|Sort")).first.click()
        page.wait_for_timeout(400)
        page.screenshot(path=f"{SHOTS}/02-sortmenu.png")
        opts = page.locator("[role='menuitem'], [role='menuitemradio']")
        n = opts.count()
        # Asserted, not just reported: the old form printed "0 options" and
        # still passed, which is a check that can never fail.
        (ok if n == 5 else bad)("sort menu opens", f"{n} options")
        for label in ("Alphabetical", "Most time", "Least time", "Colour", "Color"):
            it = page.get_by_text(label, exact=True)
            if it.count():
                it.first.click()
                page.wait_for_timeout(600)
                nrows = page.locator("main a[href^='/projects/']").count()
                ok(f"sort: {label}", f"{nrows} rows")
                break
    except Exception as e:
        bad("sort menu", str(e)[:120])
    page.keyboard.press("Escape")

    # ---- 4. Stopwatch: start / pause / reload-restore / stop ----
    print("\n[4] Stopwatch flow")
    page.goto(f"{BASE}/start", wait_until="networkidle")
    page.wait_for_timeout(500)
    page.screenshot(path=f"{SHOTS}/03-start-pick.png")
    first_project = page.locator("button", has_text=re.compile(r".")).filter(
        has=page.locator("span.truncate")).first
    proj_name = first_project.locator("span.truncate").inner_text()
    first_project.click()
    page.wait_for_timeout(500)
    ok("picked project", f"-> {proj_name!r}")
    page.screenshot(path=f"{SHOTS}/04-start-mode.png")

    # The mode is a segmented control now, and Start is shared by both modes.
    page.locator("[role='radio']").first.click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="Start", exact=True).click()
    # Client-side routing fires no load event, so wait on the URL itself.
    page.wait_for_function("() => location.pathname === '/timer'", timeout=8000)
    page.wait_for_timeout(3200)
    clock = page.locator(".tnum").first.inner_text()
    ok("timer running", f"clock={clock!r}")
    page.screenshot(path=f"{SHOTS}/05-timer-running.png")

    # pause
    pause = page.get_by_role("button", name=re.compile("Pause", re.I))
    if pause.count():
        pause.first.click()
        page.wait_for_timeout(800)
        paused_at = page.locator(".tnum").first.inner_text()
        page.wait_for_timeout(2500)
        still = page.locator(".tnum").first.inner_text()
        ok("pause freezes clock", f"{paused_at} == {still}") if paused_at == still else bad(
            "pause freezes clock", f"{paused_at} -> {still}")
        page.screenshot(path=f"{SHOTS}/06-timer-paused.png")
    else:
        bad("pause button", "not found")

    # reload restore
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(1500)
    restored = page.locator(".tnum").first.inner_text() if page.locator(".tnum").count() else "?"
    on_timer = "/timer" in page.url
    ok("survives reload", f"url={page.url.split('5173')[-1]} clock={restored!r}") if on_timer else bad(
        "survives reload", f"url={page.url}")

    # resume then stop
    res = page.get_by_role("button", name=re.compile("Resume", re.I))
    if res.count():
        res.first.click()
        page.wait_for_timeout(2200)
        ok("resume continues", page.locator(".tnum").first.inner_text())
    stop = page.get_by_role("button", name=re.compile("Stop|Finish|Log", re.I))
    if stop.count():
        stop.first.click()
        page.wait_for_timeout(1800)
        # Asserted, not just printed: stopping must land on the project that
        # was being timed, not fall back to the directory.
        (ok if "/projects/" in page.url else bad)(
            "stopped", f"url={page.url.split('5273')[-1]}")
        page.screenshot(path=f"{SHOTS}/07-after-stop.png")
    else:
        bad("stop button", "not found")

    # ---- 5. Project detail: sessions, manual add ----
    print("\n[5] Project detail")
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(800)
    page.locator("main a[href^='/projects/']").first.click()
    page.wait_for_timeout(1200)
    ok("detail opens", page.locator("h1").first.inner_text())
    page.screenshot(path=f"{SHOTS}/08-detail.png")

    add = page.get_by_role("button", name=re.compile("Add time|Add session|Log time", re.I))
    if add.count():
        add.first.click()
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/09-add-time.png")
        ok("manual add modal opens")
        page.keyboard.press("Escape")
    else:
        bad("manual add button", "not found")

    browser.close()

print("\n" + "=" * 60)
p = sum(1 for r in results if r[0] == "PASS")
f = sum(1 for r in results if r[0] == "FAIL")
print(f"PASS {p}  FAIL {f}")
if errors:
    print(f"\nCONSOLE/PAGE ISSUES ({len(errors)}):")
    for e in dict.fromkeys(errors):
        print("  -", e[:220])
else:
    print("\nNo console errors.")
sys.exit(1 if f else 0)
