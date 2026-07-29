"""A8/B15/B18 — discard, optimistic controls, and a sense of progress."""
import json
import os
import sqlite3
import urllib.request

from playwright.sync_api import sync_playwright

API = os.environ["VERIFY_API"]
BASE = os.environ["VERIFY_BASE"]
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)

results = []


def check(name, ok, detail=""):
    results.append(ok)
    print(f"  {'PASS' if ok else 'FAIL'}  {name} {detail}")


def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, method=method,
                               headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(r) as resp:
        return json.loads(resp.read() or "null")


DB = os.environ["VERIFY_DB"]


def age_running_session(seconds):
    """Make the live timer look `seconds` old.

    The API deliberately has no way to do this — PATCHing a duration finalises
    the session — and waiting a real minute in a test is not an option. The
    sandbox database is a throwaway copy, so editing it directly is the honest
    way to reach the >1min branch.
    """
    con = sqlite3.connect(DB)
    con.execute(
        "UPDATE sessions SET accumulated_seconds = ? "
        "WHERE status != 'completed'", (seconds,))
    con.commit()
    con.close()


proj = req("GET", "/projects")[0]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1200, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    natives = []
    page.on("dialog", lambda d: (natives.append(d.message), d.dismiss()))

    page.add_init_script("""
      // Delays only the app's own timer requests, inside the page, so the
      // test driver's clock is unaffected.
      const orig = window.fetch;
      window.fetch = async (...args) => {
        if (window.__slowTimer && String(args[0]).includes('/api/timer/')) {
          await new Promise(r => setTimeout(r, 2500));
        }
        return orig(...args);
      };
    """)

    def await_timer():
        # Client-side routing fires no load event, so wait on the URL itself.
        page.wait_for_function("() => location.pathname === '/timer'", timeout=10000)

    def start_stopwatch():
        page.goto(f"{BASE}/projects/{proj['id']}", wait_until="networkidle")
        # Scoped to main: the sidebar has its own "Start timer" that goes to
        # the chooser instead.
        page.locator("main").get_by_role("button", name="Start timer").click()
        await_timer()
        page.wait_for_timeout(1200)

    # ================= B18: the stopwatch says when it started =============
    start_stopwatch()
    body = page.locator("body").inner_text()
    check("stopwatch states its start time", "Started" in body,
          repr([l for l in body.split("\n") if "Started" in l]))
    page.screenshot(path=f"{SHOTS}/A0-stopwatch.png")

    # ================= B15: pause applies without waiting =================
    page.evaluate("window.__slowTimer = true")

    clock = page.locator(".tnum").first
    before = clock.inner_text()
    page.get_by_role("button", name="Pause").click()
    page.wait_for_timeout(400)  # far inside the 2.5s the server is stalled for

    icon_flipped = page.get_by_role("button", name="Resume").count() == 1
    check("pause flips the control immediately", icon_flipped,
          "within 400ms of a 2.5s round-trip")
    check("pause button is not disabled while pending",
          page.get_by_role("button", name="Resume").is_enabled())

    frozen_a = clock.inner_text()
    page.wait_for_timeout(1100)
    frozen_b = clock.inner_text()
    check("clock freezes immediately", frozen_a == frozen_b,
          f"{frozen_a} == {frozen_b}")
    # The critical regression: freezing must not rewind to the last value the
    # server sent.
    def secs(t):
        parts = [int(x) for x in t.split(":")]
        return parts[0] * 60 + parts[1] if len(parts) == 2 else \
            parts[0] * 3600 + parts[1] * 60 + parts[2]
    check("and does not jump backwards", secs(frozen_a) >= secs(before),
          f"{before} -> {frozen_a}")

    page.evaluate("window.__slowTimer = false")
    page.wait_for_timeout(2600)
    check("server value reconciles", page.get_by_role("button", name="Resume").count() == 1,
          f"clock={clock.inner_text()}")
    page.screenshot(path=f"{SHOTS}/A1-stopwatch-paused.png")

    # ================= A8: discard =================
    def completed_count():
        return len([x for x in req("GET", f"/projects/{proj['id']}/sessions")
                    if x["status"] == "completed"])

    sessions_before = completed_count()
    check("discard is offered", page.get_by_text("Discard without logging").count() == 1)

    # Past a minute it must confirm — below it, confirming would be noise.
    age_running_session(300)
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(800)
    page.get_by_text("Discard without logging").click()
    page.wait_for_timeout(500)
    body = page.locator("body").inner_text()
    check("discard past a minute confirms first", "Discard this timer?" in body,
          repr(body[-120:]))
    check("the confirmation names what is lost",
          "thrown away" in body and "5m" in body,
          repr([l for l in body.split("\n") if "thrown away" in l]))
    page.screenshot(path=f"{SHOTS}/A2-discard-confirm.png")

    page.get_by_role("button", name="Discard", exact=True).click()
    page.wait_for_timeout(1500)
    check("discard logs nothing", completed_count() == sessions_before,
          f"{sessions_before} -> {completed_count()} completed")
    check("no active timer remains", req("GET", "/timer/active") is None)
    check("and it says so",
          "nothing was logged" in page.locator("body").inner_text())

    # ================= A8: finish & log offers Undo =================
    start_stopwatch()
    page.get_by_role("button", name="Finish & log").click()
    page.wait_for_timeout(1500)
    body = page.locator("body").inner_text()
    check("finishing confirms what was logged", "logged" in body,
          repr([l for l in body.split("\n") if "logged" in l]))
    check("finishing offers Undo", page.get_by_role("button", name="Undo").count() == 1)
    logged_count = len(req("GET", f"/projects/{proj['id']}/sessions"))
    page.get_by_role("button", name="Undo").click()
    page.wait_for_timeout(1500)
    check("undo removes the logged session",
          len(req("GET", f"/projects/{proj['id']}/sessions")) == logged_count - 1)

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
print("native dialogs:", natives or "none")
