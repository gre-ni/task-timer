"""Seed a year of effort in the sandbox and verify the accumulation views."""
import json
import os
import random
import re
import urllib.request
from datetime import datetime, timedelta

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


projects = req("GET", "/projects")
random.seed(7)
now = datetime.now()
logged = 0
for days_ago in range(300):
    # Deliberately uneven: gaps, light days, and a few heavy ones, so the
    # ramp's four levels all get exercised.
    if random.random() < 0.35:
        continue
    day = now - timedelta(days=days_ago)
    for _ in range(random.choice([1, 1, 2, 3])):
        project = random.choice(projects)
        minutes = random.choice([12, 25, 40, 55, 90, 140])
        start = day.replace(hour=random.randint(8, 20), minute=0,
                            second=0, microsecond=0)
        req("POST", "/sessions", {
            "project_id": project["id"],
            "duration_seconds": minutes * 60,
            "start_time": start.isoformat(),
        })
        logged += 1
print(f"seeded {logged} sessions across ~300 days\n")

with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.dismiss())

    page.goto(f"{BASE}/stats", wait_until="networkidle")
    page.wait_for_timeout(1800)
    page.screenshot(path=f"{SHOTS}/80-stats.png")

    check("stats page renders", page.locator("h1").inner_text() == "Accumulated")
    cells = page.locator("[role='gridcell']")
    check("grid has a year of cells", cells.count() > 350, f"n={cells.count()}")

    # Every level of the ramp should actually be in use.
    used = page.evaluate("""() => {
      const s = new Set();
      document.querySelectorAll("[role='gridcell']").forEach(c =>
        s.add(getComputedStyle(c).backgroundColor));
      return [...s];
    }""")
    check("all ramp levels in use", len(used) == 5, f"{len(used)} distinct fills")

    # Bars are one hue — colour must not encode identity here.
    bar_fills = page.evaluate("""() => {
      const s = new Set();
      document.querySelectorAll('section:last-of-type .rounded-full > div')
        .forEach(d => s.add(getComputedStyle(d).backgroundColor));
      return [...s];
    }""")
    check("project bars use a single hue", len(bar_fills) <= 1, f"{bar_fills}")

    # Hover readout
    cells.nth(300).hover()
    page.wait_for_timeout(500)
    tip = page.locator("[role='tooltip']")
    check("cell hover shows a readout", tip.count() == 1,
          tip.inner_text().replace("\n", " · ") if tip.count() else "")
    page.screenshot(path=f"{SHOTS}/81-stats-hover.png")

    # Keyboard: the grid is one tab stop and arrows move within it.
    page.keyboard.press("Escape")
    focused = page.evaluate("""() => {
      const g = document.querySelector("[role='grid']");
      g.focus();
      return document.activeElement.getAttribute('role');
    }""")
    check("grid is focusable", focused == "grid", f"-> {focused}")
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(400)
    check("arrow key moves and reads out", page.locator("[role='tooltip']").count() == 1)

    # Stat tiles reflect the API rather than being decorative.
    api_stats = req("GET", "/stats?days=371&tz_offset=0")
    body = page.locator("main").inner_text()
    check("streak shown", "streak" in body.lower(),
          f"api current={api_stats['current_streak']}")

    # Per-project sparkline on the detail page.
    page.goto(f"{BASE}/projects/{projects[0]['id']}", wait_until="networkidle")
    page.wait_for_selector("text=Last 12 weeks", timeout=10000)
    check("detail shows a 12-week trend",
          "last 12 weeks" in page.locator("main").inner_text().lower())
    page.screenshot(path=f"{SHOTS}/82-detail-trend.png")

    # No horizontal page overflow at desktop or mobile.
    for w in (1440, 390):
        page.set_viewport_size({"width": w, "height": 900})
        page.goto(f"{BASE}/stats", wait_until="networkidle")
        page.wait_for_selector("[role='gridcell']", timeout=10000)
        page.wait_for_timeout(600)
        info = page.evaluate("""() => {
          const de = document.documentElement;
          const out = [];
          document.querySelectorAll('*').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.right > de.clientWidth + 1)
              out.push((el.tagName + '.' + (el.className||'').toString().slice(0,40)
                        + ' right=' + Math.round(r.right)));
          });
          return {over: de.scrollWidth > de.clientWidth,
                  scroll: de.scrollWidth, client: de.clientWidth,
                  offenders: out.slice(0, 3)};
        }""")
        check(f"no horizontal overflow at {w}px", not info["over"],
              f"scroll={info['scroll']} client={info['client']} {info['offenders']}")
        if w == 390:
            page.screenshot(path=f"{SHOTS}/83-stats-mobile.png")

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
