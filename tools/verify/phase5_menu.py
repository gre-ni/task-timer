"""B8/B7 — the sort control has a real accessibility contract, and never
hides the value it exists to report."""
import os

from playwright.sync_api import sync_playwright

BASE = os.environ["VERIFY_BASE"]
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)

results = []


def check(name, ok, detail=""):
    results.append(ok)
    print(f"  {'PASS' if ok else 'FAIL'}  {name} {detail}")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(BASE, wait_until="networkidle")
    # Anchored on the attribute, not the label — the label is the thing under
    # test and changes as soon as the sort does.
    trigger = page.locator("button[aria-haspopup='menu']")

    check("trigger states the current value",
          trigger.count() == 1 and "Recently added" in trigger.inner_text(),
          repr(trigger.inner_text() if trigger.count() else None))
    check("collapsed trigger reports aria-expanded",
          trigger.get_attribute("aria-expanded") == "false",
          f"={trigger.get_attribute('aria-expanded')}")
    check("declares it opens a menu",
          trigger.get_attribute("aria-haspopup") == "menu",
          f"={trigger.get_attribute('aria-haspopup')}")

    # ---- keyboard: open, arrow, select ----
    trigger.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(300)
    check("expanded state flips",
          trigger.get_attribute("aria-expanded") == "true")

    menu = page.locator("[role='menu']")
    check("menu has role=menu", menu.count() == 1)
    items = page.locator("[role='menuitemradio']")
    check("options are radio items (value is readable)", items.count() == 5,
          f"n={items.count()}")
    checked = page.locator("[role='menuitemradio'][aria-checked='true']")
    check("current option is aria-checked", checked.count() == 1,
          repr(checked.inner_text() if checked.count() else None))
    check("focus moved into the menu", page.evaluate(
        """() => document.querySelector("[role='menu']")
                 .contains(document.activeElement)"""))
    page.screenshot(path=f"{SHOTS}/98-sortmenu.png")

    # Arrow down twice from "Recently added" -> "Most time", then choose it.
    # The waits matter: the roving tabindex moves on a React re-render, so
    # firing both keys back to back outruns it and reads a stale activeElement.
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(150)
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(150)
    focused = page.evaluate("() => document.activeElement.textContent.trim()")
    check("arrow keys move through the options", focused == "Most time",
          f"on “{focused}”")
    page.keyboard.press("Enter")
    page.wait_for_timeout(700)

    check("choosing applies the sort",
          "Most time" in trigger.inner_text(), repr(trigger.inner_text()))
    check("focus returns to the trigger", page.evaluate(
        """() => document.activeElement.getAttribute('aria-haspopup') === 'menu'"""))
    check("menu closed", page.locator("[role='menu']").count() == 0)

    # ---- Escape closes without changing anything ----
    page.keyboard.press("Enter")
    page.wait_for_timeout(300)
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(150)
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    check("Escape closes", page.locator("[role='menu']").count() == 0)
    check("Escape changes nothing", "Most time" in trigger.inner_text(),
          repr(trigger.inner_text()))

    # ---- B7: the value survives a narrow viewport ----
    for w in (390, 320):
        page.set_viewport_size({"width": w, "height": 800})
        page.wait_for_timeout(250)
        text = trigger.inner_text().strip()
        check(f"value still shown at {w}px", text != "", repr(text))
    page.screenshot(path=f"{SHOTS}/99-sortmenu-320.png")

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
