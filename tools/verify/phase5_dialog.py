"""B10 — does the dialog actually honour the dialog contract?"""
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
    page = b.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    console = []
    page.on("console", lambda m: console.append(f"{m.type}: {m.text}")
            if m.type in ("error", "warning") else None)

    pid = req("/projects")[0]["id"]
    page.goto(f"{BASE}/projects/{pid}", wait_until="networkidle")

    trigger = page.get_by_role("button", name="Add time")
    trigger.click()
    page.wait_for_timeout(400)

    # ---- role / name ----
    info = page.evaluate("""() => {
      const d = document.querySelector('[role="dialog"]');
      if (!d) return null;
      const labelledby = d.getAttribute('aria-labelledby');
      const labelEl = labelledby && document.getElementById(labelledby);
      const root = document.getElementById('root');
      const a = document.activeElement;
      return {
        modal: d.getAttribute('aria-modal'),
        rootHidden: root && root.getAttribute('aria-hidden'),
        labelledby: !!labelledby,
        labelText: labelEl ? labelEl.textContent.trim() : null,
        bodyOverflow: getComputedStyle(document.body).overflow,
        activeInside: d.contains(a),
        activeTag: a.tagName,
        activeLabel: a.getAttribute('aria-label') || a.id || '',
      };
    }""")
    check("has role=dialog", info is not None)
    # Radix hides the rest of the page rather than setting aria-modal. That is
    # the stronger of the two guarantees — aria-modal support is uneven, while
    # aria-hidden on outside content is honoured everywhere.
    check("rest of the page is hidden from AT",
          bool(info) and info["rootHidden"] == "true",
          f"#root aria-hidden={info['rootHidden'] if info else '?'}, "
          f"aria-modal={info['modal'] if info else '?'}")
    check("labelled by its heading", bool(info) and info["labelledby"]
          and info["labelText"] == "Add time", f"{info['labelText'] if info else '?'}")
    check("body scroll is locked", bool(info) and info["bodyOverflow"] == "hidden",
          f"overflow={info['bodyOverflow'] if info else '?'}")
    check("focus moves into the dialog", bool(info) and info["activeInside"],
          f"on {info['activeTag'] if info else '?'}")
    # A form dialog should open on its first field, not on the × .
    check("initial focus is the first field",
          bool(info) and info["activeTag"] in ("INPUT", "TEXTAREA"),
          f"on {info['activeTag'] if info else '?'} "
          f"{info['activeLabel'] if info else ''}")

    # ---- visible close affordance ----
    check("has a visible close button",
          page.get_by_role("button", name="Close").is_visible())

    # ---- focus trap: tab all the way round and stay inside ----
    escaped = page.evaluate("""() => {
      const d = document.querySelector('[role="dialog"]');
      return !d.contains(document.activeElement);
    }""")
    for _ in range(14):
        page.keyboard.press("Tab")
    still_inside = page.evaluate("""() => {
      const d = document.querySelector('[role="dialog"]');
      return {inside: d.contains(document.activeElement),
              tag: document.activeElement.tagName,
              label: document.activeElement.getAttribute('aria-label') || ''};
    }""")
    check("focus is trapped after 14 tabs", still_inside["inside"],
          f"landed on {still_inside['tag']} {still_inside['label']}")
    page.screenshot(path=f"{SHOTS}/92-dialog.png")

    # ---- clean form: Escape closes, focus returns to the trigger ----
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)
    restored = page.evaluate("""() => {
      const a = document.activeElement;
      return {open: !!document.querySelector('[role="dialog"]'),
              tag: a.tagName,
              isBody: a === document.body,
              text: a === document.body ? '<body>' : (a.textContent || '').trim().slice(0, 20),
              overflow: getComputedStyle(document.body).overflow};
    }""")
    check("Escape closes a clean form", not restored["open"])
    check("focus restored to the trigger",
          not restored["isBody"] and "Add time" in restored["text"],
          f"on {restored['tag']} “{restored['text']}”")
    check("scroll lock released", restored["overflow"] != "hidden",
          f"overflow={restored['overflow']}")

    # ---- dirty form: backdrop click must NOT silently discard ----
    page.get_by_role("button", name="Add time").click()
    page.wait_for_timeout(300)
    page.get_by_label("Note (optional)").fill("a long note I do not want to lose")
    page.mouse.click(20, 20)  # backdrop, far from the panel
    page.wait_for_timeout(500)

    body = page.locator("body").inner_text()
    check("backdrop click on a dirty form asks first",
          "Discard your changes?" in body, repr(body[-90:]))
    page.screenshot(path=f"{SHOTS}/93-dialog-discard.png")

    # Cancelling the discard keeps the typed text.
    page.get_by_role("button", name="Cancel").last.click()
    page.wait_for_timeout(400)
    kept = page.get_by_label("Note (optional)")
    check("declining the discard keeps the text",
          kept.count() > 0 and "long note" in kept.input_value(),
          repr(kept.input_value() if kept.count() else None))

    # Confirming it does close.
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)
    page.get_by_role("button", name="Discard").click()
    page.wait_for_timeout(500)
    check("confirming the discard closes the form",
          page.get_by_label("Note (optional)").count() == 0)

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
noisy = [c for c in console if "Download the React DevTools" not in c]
print("console:", noisy or "clean")
