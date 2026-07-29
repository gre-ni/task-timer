"""A13 — keyboard shortcuts, and the discipline of not stealing keystrokes."""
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


with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(BASE, wait_until="networkidle")

    # ---- ? opens the help sheet ----
    page.keyboard.press("?")
    page.wait_for_timeout(500)
    body = page.locator("body").inner_text()
    check("? opens the shortcut list", "Keyboard shortcuts" in body)
    check("it documents the bindings",
          all(k in body for k in ("Space", "Esc", "/")),
          repr([l for l in body.split("\n") if "Pause" in l or "Search" in l]))
    page.screenshot(path=f"{SHOTS}/A7-shortcuts.png")
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)
    check("Escape closes it", "Keyboard shortcuts" not in
          page.locator("body").inner_text())

    # ---- / focuses search ----
    page.keyboard.press("/")
    page.wait_for_timeout(300)
    focused = page.evaluate(
        "() => document.activeElement.getAttribute('placeholder') || ''")
    check("/ focuses the search field", "Search" in focused, repr(focused))

    # ---- and typing into it is not hijacked ----
    page.keyboard.type("s/?")
    page.wait_for_timeout(300)
    value = page.evaluate("() => document.activeElement.value")
    check("shortcuts don't steal keystrokes while typing", value == "s/?",
          repr(value))
    check("and no timer was started by the 's'", req("/timer/active") is None)
    page.keyboard.press("Escape")

    # ---- s starts a timer on the last project ----
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(400)
    page.keyboard.press("s")
    page.wait_for_function("() => location.pathname === '/timer'", timeout=8000)
    page.wait_for_timeout(1200)
    active = req("/timer/active")
    check("s starts a timer", active is not None)
    check("on a real project", bool(active) and active["project_id"] is not None,
          f"project_id={active['project_id'] if active else None}")

    # ---- Space pauses, Space resumes ----
    page.keyboard.press(" ")
    page.wait_for_timeout(700)
    check("Space pauses",
          page.get_by_role("button", name="Resume").count() == 1)
    page.keyboard.press(" ")
    page.wait_for_timeout(700)
    check("Space resumes",
          page.get_by_role("button", name="Pause").count() == 1)

    # ---- Escape minimises without stopping ----
    page.keyboard.press("Escape")
    page.wait_for_timeout(600)
    check("Escape minimises", page.evaluate("() => location.pathname") == "/")
    check("and the timer keeps running", req("/timer/active") is not None)

    # ---- s must not start a second timer from the timer screen ----
    page.goto(f"{BASE}/timer", wait_until="networkidle")
    page.wait_for_timeout(800)
    first_id = req("/timer/active")["id"]
    page.keyboard.press("s")
    page.wait_for_timeout(900)
    check("s is inert on the timer screen",
          req("/timer/active")["id"] == first_id)

    # Leave nothing running behind.
    page.get_by_text("Discard without logging").click()
    page.wait_for_timeout(600)
    if page.get_by_role("button", name="Discard", exact=True).count():
        page.get_by_role("button", name="Discard", exact=True).click()
        page.wait_for_timeout(900)

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
