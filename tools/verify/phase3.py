"""Verify the sidebar layout, the colour rule, and one-click start."""
import os
import re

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
    page.on("dialog", lambda d: d.dismiss())
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1400)
    page.screenshot(path=f"{SHOTS}/70-sidebar-desktop.png")

    # --- Sidebar present, with projects and totals ---
    rail = page.locator("aside")
    check("sidebar rendered", rail.count() == 1)
    rail_links = rail.locator("a[href^='/projects/']")
    check("rail lists projects", rail_links.count() > 0, f"n={rail_links.count()}")
    check("rail shows totals", bool(re.search(r"\d+h|\d+m", rail.inner_text())))
    check("rail width is 240px",
          abs(rail.bounding_box()["width"] - 240) < 2,
          f"{rail.bounding_box()['width']}px")

    # --- A5: content rows must not be tint-filled ---
    row_bg = page.evaluate("""() => {
      const row = document.querySelector('main div.rounded-2xl.border');
      return getComputedStyle(row).backgroundColor;
    }""")
    check("directory rows are neutral", row_bg in ("rgb(255, 255, 255)",),
          f"-> {row_bg}")

    # --- A2: one-click start from a directory row ---
    row = page.locator("main div.group").first
    row.hover()
    page.wait_for_timeout(400)
    page.screenshot(path=f"{SHOTS}/71-row-hover-start.png")
    start_btn = page.get_by_role("button", name=re.compile(r"^Start timer on ")).first
    check("row exposes a start button", start_btn.count() > 0)
    start_btn.click()
    page.wait_for_url("**/timer", timeout=8000)
    page.wait_for_timeout(1500)
    check("one click reached the timer", "/timer" in page.url, page.url.split("5273")[-1])

    # --- B1: the primary action colour must not depend on the project ---
    finish_bg = page.evaluate("""() => {
      const b = [...document.querySelectorAll('button')]
        .find(x => /Finish|End/.test(x.textContent));
      return b ? getComputedStyle(b).backgroundColor : null;
    }""")
    check("finish button uses the constant primary",
          finish_bg == "rgb(35, 32, 25)", f"-> {finish_bg}")
    page.screenshot(path=f"{SHOTS}/72-timer.png")

    # Stop so the run leaves nothing live.
    fin = page.get_by_role("button", name=re.compile("Finish|End", re.I))
    if fin.count():
        fin.first.click()
        page.wait_for_timeout(1400)

    # --- Sidebar selection state, and mobile fallback ---
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1000)
    rail.locator("a[href^='/projects/']").first.click()
    page.wait_for_timeout(1200)
    page.screenshot(path=f"{SHOTS}/73-detail-selected.png")
    selected_bg = page.evaluate("""() => {
      const path = location.pathname;
      const a = document.querySelector(`aside a[href="${path}"]`);
      return a ? getComputedStyle(a).backgroundColor : null;
    }""")
    check("selected rail row is tinted",
          selected_bg not in (None, "rgba(0, 0, 0, 0)"), f"-> {selected_bg}")

    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(800)
    check("rail hidden on mobile", not rail.is_visible())
    page.screenshot(path=f"{SHOTS}/74-mobile.png")

    b.close()

print(f"\n{'=' * 50}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
