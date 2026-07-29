"""Verify the Phase 1 trust-and-correctness fixes actually changed behaviour."""
import os
import re

from playwright.sync_api import sync_playwright

BASE = os.environ["VERIFY_BASE"]
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)

results = []


def check(name, passed, detail=""):
    results.append((passed, name, detail))
    print(f"  {'PASS' if passed else 'FAIL'}  {name} {detail}")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900})
    page.on("dialog", lambda d: d.dismiss())

    # ---- A3: the headline total must ignore the search filter ----
    print("\n[A3] headline total vs filter")
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1000)
    headline = page.locator("h1 + p")
    before = headline.inner_text().split("·")[0].strip()

    page.get_by_placeholder("Search projects…").fill("zzzznothing")
    page.wait_for_timeout(900)
    after = headline.inner_text().split("·")[0].strip()
    check("total unchanged by empty search", before == after, f"{before!r} -> {after!r}")
    check("total is not 0h", "0h invested" not in after, f"-> {after!r}")

    page.get_by_placeholder("Search projects…").fill("a")
    page.wait_for_timeout(900)
    full = headline.inner_text()
    check("filter subtotal is labelled", "in this filter" in full, f"-> {full!r}")
    page.get_by_placeholder("Search projects…").fill("")
    page.wait_for_timeout(700)

    # ---- B11: modal must not remember a cancelled entry ----
    print("\n[B11] modal state after cancel")
    page.locator("a[href^='/projects/']").first.click()
    page.wait_for_timeout(1000)
    page.get_by_role("button", name=re.compile("Add time", re.I)).first.click()
    page.wait_for_timeout(600)
    hours = page.locator("input[type='number']").first
    hours.fill("7")
    page.wait_for_timeout(200)
    page.get_by_role("button", name="Cancel").click()
    page.wait_for_timeout(600)
    page.get_by_role("button", name=re.compile("Add time", re.I)).first.click()
    page.wait_for_timeout(600)
    reopened = page.locator("input[type='number']").first.input_value()
    check("cancelled value discarded", reopened == "0", f"hours reopened as {reopened!r}")
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)

    # ---- A4: a running pomodoro must survive a reload ----
    print("\n[A4] pomodoro survives reload")
    page.goto(f"{BASE}/start", wait_until="networkidle")
    page.wait_for_timeout(800)
    page.locator("button", has_text=re.compile(r".")).filter(
        has=page.locator("span.truncate")).first.click()
    page.wait_for_timeout(600)
    page.get_by_role("button", name="Start focus").click()
    page.wait_for_url("**/timer", timeout=8000)
    page.wait_for_timeout(1500)
    before_reload = page.locator("body").inner_text()
    check("pomodoro view rendered", "Focus" in before_reload, "")

    page.reload(wait_until="networkidle")
    page.wait_for_timeout(2000)
    after_reload = page.locator("body").inner_text()
    check("still pomodoro after reload", "Focus" in after_reload,
          "(stopwatch face would mean regression)")
    page.screenshot(path=f"{SHOTS}/50-pomodoro-reload.png")

    # ---- A12.1: tab title mirrors the running timer ----
    print("\n[A12.1] document.title")
    title = page.title()
    check("title shows a clock", bool(re.search(r"\d+:\d{2}", title)), f"-> {title!r}")

    # Clean up: end the session so the shared DB copy is left tidy.
    end = page.get_by_role("button", name=re.compile("End|Finish|Stop", re.I))
    if end.count():
        end.first.click()
        page.wait_for_timeout(1200)

    b.close()

passed = sum(1 for r in results if r[0])
print("\n" + "=" * 56)
print(f"PASS {passed}  FAIL {len(results) - passed}")
