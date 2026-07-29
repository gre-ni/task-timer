"""B14 — does every successful mutation say so, and does every failure?"""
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
    page = b.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    pid = req("/projects")[0]["id"]
    name = req(f"/projects/{pid}")["name"]

    # ---- success path: manual time add ----
    page.goto(f"{BASE}/projects/{pid}", wait_until="networkidle")
    page.get_by_role("button", name="Add time").first.click()
    page.wait_for_timeout(300)
    page.get_by_label("Minutes").fill("7")
    page.get_by_role("button", name="Add time", exact=True).last.click()
    page.wait_for_timeout(900)

    toasts = page.locator("[data-radix-toast-viewport] li, [role='status']")
    body = page.locator("body").inner_text()
    check("add-time fires a confirmation", "7m added to" in body, repr(body[-140:]))
    check("confirmation names the project", name in body.split("7m added to")[-1][:60]
          if "7m added to" in body else False)
    page.screenshot(path=f"{SHOTS}/90-toast-success.png")

    # It must not linger forever, and must not vanish instantly either.
    page.wait_for_timeout(1500)
    check("still visible at 2.4s", "7m added to" in page.locator("body").inner_text())

    # ---- dismiss ----
    page.get_by_role("button", name="Dismiss").first.click()
    page.wait_for_timeout(500)
    check("dismiss removes it", "7m added to" not in page.locator("body").inner_text())

    # ---- error path: a save that fails inside a dialog ----
    # It must be reported *in the dialog*: an open dialog marks the rest of
    # the page aria-hidden, so a corner toast would never reach a screen
    # reader here.
    page.route("**/api/**", lambda route: route.abort())
    page.get_by_role("button", name="Add time").first.click()
    page.wait_for_timeout(300)
    page.get_by_label("Minutes").fill("5")
    page.get_by_role("button", name="Add time", exact=True).last.click()
    page.wait_for_timeout(1200)

    alert = page.locator("[role='alert']")
    check("failure is announced in the dialog", alert.count() == 1,
          repr(alert.inner_text() if alert.count() else None))
    check("the alert is inside the dialog, not aria-hidden", page.evaluate(
        """() => {
             const a = document.querySelector("[role='alert']");
             const d = document.querySelector("[role='dialog']");
             return !!(a && d && d.contains(a));
           }"""))
    check("no corner toast duplicates it",
          page.locator(".on-ink").count() == 0,
          f"{page.locator('.on-ink').count()} toasts")
    # The dialog must still be open with the typed value intact.
    check("dialog stays open on failure",
          page.get_by_label("Minutes").count() >= 1)
    check("typed value survives",
          page.get_by_label("Minutes").input_value() == "5"
          if page.get_by_label("Minutes").count() else False)
    # And the submit button must be usable again, not stuck on "Saving…".
    submit = page.get_by_role("button", name="Add time", exact=True).last
    check("submit re-enabled", submit.is_enabled())
    page.screenshot(path=f"{SHOTS}/91-toast-error.png")

    # ---- focus indicator on the dark toast ----
    # Outside any dialog, so the toast is reachable. F8 is Radix's documented
    # hotkey for moving focus into the toast viewport, and it counts as real
    # keyboard focus — .focus() from script does not trigger :focus-visible.
    page.unroute("**/api/**")
    page.keyboard.press("Escape")          # leave the dialog
    page.wait_for_timeout(400)
    if page.get_by_role("button", name="Discard").count():
        page.get_by_role("button", name="Discard").click()
        page.wait_for_timeout(400)

    page.get_by_role("button", name="Add time").first.click()
    page.wait_for_timeout(300)
    page.get_by_label("Minutes").fill("3")
    page.get_by_role("button", name="Add time", exact=True).last.click()
    page.wait_for_timeout(1000)

    page.keyboard.press("F8")
    page.keyboard.press("Tab")
    ring = page.evaluate("""() => {
      const toast = document.querySelector('.on-ink');
      const el = document.activeElement;
      if (!toast) return null;
      const cs = getComputedStyle(el);
      return {
        focusVar: getComputedStyle(toast).getPropertyValue('--focus').trim(),
        inToast: toast.contains(el),
        name: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20),
        outlineColor: cs.outlineColor,
        outlineWidth: cs.outlineWidth,
        visible: el.matches(':focus-visible'),
      };
    }""")
    check("toast inverts the focus token", bool(ring) and ring["focusVar"] == "#fbfaf8",
          f"{ring}")
    check("keyboard focus lands inside the toast", bool(ring) and ring["inToast"],
          f"on {ring['name'] if ring else '?'}")
    check("and paints a visible light ring",
          bool(ring) and ring["visible"] and ring["outlineWidth"] != "0px"
          and ring["outlineColor"] != "rgb(31, 28, 25)",
          f"{ring['outlineColor'] if ring else '?'} @ {ring['outlineWidth'] if ring else '?'}")

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
