"""B5 + B18 — parallel mode control, and pomodoro progress."""
import json
import os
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


def req(path):
    with urllib.request.urlopen(API + path) as r:
        return json.loads(r.read())


proj = req("/projects")[0]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1200, "height": 950})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    # ---------------- B5: the two modes are peers ----------------
    page.goto(f"{BASE}/start", wait_until="networkidle")
    # Scoped to main: the sidebar lists the same project names and would
    # navigate away from the start flow instead of choosing within it.
    page.locator("main").get_by_role("button", name=proj["name"]).click()
    page.wait_for_timeout(500)

    group = page.locator("[role='radiogroup']")
    check("mode is a single control", group.count() == 1)
    radios = page.locator("[role='radio']")
    check("both modes are peers in it", radios.count() == 2,
          f"n={radios.count()}")
    check("stopwatch is selected by default",
          radios.nth(0).get_attribute("aria-checked") == "true")
    check("exactly one Start button",
          page.get_by_role("button", name="Start", exact=True).count() == 1)
    check("no emoji in the mode control",
          "🍅" not in page.locator("main").inner_text())
    page.screenshot(path=f"{SHOTS}/A4-mode-stopwatch.png")

    # Arrow keys move within the group, as radio semantics require.
    radios.nth(0).focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(300)
    check("arrow key switches mode",
          radios.nth(1).get_attribute("aria-checked") == "true")
    check("panel swaps to the pomodoro settings",
          "Short break" in page.locator("main").inner_text())
    check("still exactly one Start button",
          page.get_by_role("button", name="Start", exact=True).count() == 1)
    page.screenshot(path=f"{SHOTS}/A5-mode-pomodoro.png")

    # Both cards used to be different heights; now one panel serves both.
    heights = []
    for i in (0, 1):
        radios.nth(i).click()
        page.wait_for_timeout(250)
        heights.append(page.evaluate(
            """() => document.querySelector('main').getBoundingClientRect().height"""))
    check("layout does not jump between modes", abs(heights[0] - heights[1]) < 2,
          f"{heights[0]:.0f}px vs {heights[1]:.0f}px")

    # ---------------- B18: pomodoro progress ----------------
    radios.nth(1).click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="Start", exact=True).click()
    page.wait_for_function("() => location.pathname === '/timer'", timeout=10000)
    page.wait_for_timeout(1500)

    check("draws a progress ring", page.locator("svg circle").count() >= 2,
          f"{page.locator('svg circle').count()} circles")
    body = page.locator("main, body").first.inner_text()
    check("states when the phase ends", "until" in body,
          repr([l for l in body.split("\n") if "until" in l]))
    check("offers +1 min", page.get_by_role("button", name="1 min").count() == 1)
    check("offers Skip", "Skip to break" in body)

    dots = page.locator("[role='img'][aria-label^='Round']")
    check("round progress is labelled, not colour-only", dots.count() == 1,
          dots.get_attribute("aria-label") if dots.count() else "")
    size = page.evaluate("""() => {
      const d = document.querySelector("[role='img'][aria-label^='Round'] span");
      return d ? Math.round(d.getBoundingClientRect().width) : 0;
    }""")
    check("dots are at least 10px", size >= 10, f"{size}px")
    page.screenshot(path=f"{SHOTS}/A6-pomodoro.png")

    # +1 min must extend this phase only, not the configured length.
    before = page.locator(".tnum").first.inner_text()
    page.get_by_role("button", name="1 min").click()
    page.wait_for_timeout(400)
    after = page.locator(".tnum").first.inner_text()

    def mmss(t):
        m, s = t.split(":")
        return int(m) * 60 + int(s)

    check("+1 min adds a minute", 55 <= mmss(after) - mmss(before) <= 65,
          f"{before} -> {after}")

    # Discard rather than log the partial focus block.
    page.get_by_text("Discard without logging").click()
    page.wait_for_timeout(1200)
    check("pomodoro can be discarded",
          "nothing was logged" in page.locator("body").inner_text())
    check("no active timer remains", req("/timer/active") is None)

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
