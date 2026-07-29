"""A6 — destructive actions state their consequence, and are undoable."""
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


def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, method=method,
                               headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(r) as resp:
        return json.loads(resp.read() or "null")


# A small project (under the type-to-confirm threshold) and a big one over it.
small = req("POST", "/projects", {"name": "Tiny Thing", "color": "sage"})
req("POST", "/sessions", {"project_id": small["id"], "duration_seconds": 600})
big = req("POST", "/projects", {"name": "Big Thing", "color": "rose"})
for _ in range(3):
    req("POST", "/sessions", {"project_id": big["id"], "duration_seconds": 5 * 3600})

with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    dialogs = []
    page.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))

    # ---- no native confirm anywhere ----
    page.goto(f"{BASE}/projects/{small['id']}", wait_until="networkidle")

    # ---- session delete: optimistic, no confirmation, undoable ----
    before = len(req("GET", f"/projects/{small['id']}/sessions"))
    page.locator("[aria-label='Delete session']").first.click(force=True)
    page.wait_for_timeout(250)
    body = page.locator("body").inner_text()
    check("session delete asks for no confirmation", "Delete this session?" not in body)
    check("row leaves immediately (optimistic)",
          page.locator("[aria-label='Delete session']").count() == before - 1,
          f"{page.locator('[aria-label=\"Delete session\"]').count()} rows left")
    check("undo is offered", "Undo" in body, repr(body[-80:]))
    page.screenshot(path=f"{SHOTS}/94-session-undo.png")

    page.get_by_role("button", name="Undo").click()
    page.wait_for_timeout(1200)
    after = req("GET", f"/projects/{small['id']}/sessions")
    check("undo restores the session", len(after) == before,
          f"{before} -> {len(after)}")
    check("restored with the same duration",
          bool(after) and after[0]["elapsed_seconds"] == 600,
          f"{after[0]['elapsed_seconds'] if after else '?'}s")

    # ---- project delete: overflow menu, not a neighbour of Edit ----
    page.reload(wait_until="networkidle")
    check("delete is not a top-level icon button",
          page.locator("[aria-label='Delete project']").count() == 0)
    page.get_by_role("button", name="Project actions").click()
    page.wait_for_timeout(300)
    menu = page.locator("[role='menu']")
    check("overflow menu opens", menu.count() == 1)
    check("menu has both actions",
          "Edit project" in menu.inner_text() and "Delete project" in menu.inner_text(),
          repr(menu.inner_text().replace("\n", " / ")))
    page.screenshot(path=f"{SHOTS}/95-project-menu.png")

    page.get_by_role("menuitem", name="Delete project").click()
    page.wait_for_timeout(400)
    body = page.locator("body").inner_text()
    check("no native confirm was used", dialogs == [], f"{dialogs}")
    check("dialog names the project", "Tiny Thing" in body)
    check("states the session count", "1 session" in body, repr(body[:200]))
    check("states the time at stake", "10m" in body)
    check("says it cannot be undone", "cannot be undone" in body)
    check("small project needs no typing",
          "to confirm" not in body, "type-to-confirm correctly absent")
    page.screenshot(path=f"{SHOTS}/96-delete-small.png")

    # Cancel must not delete.
    page.get_by_role("button", name="Cancel").click()
    page.wait_for_timeout(500)
    check("cancel leaves the project alone",
          any(p["id"] == small["id"] for p in req("GET", "/projects")))

    # ---- big project: type-to-confirm ----
    page.goto(f"{BASE}/projects/{big['id']}", wait_until="networkidle")
    page.get_by_role("button", name="Project actions").click()
    page.wait_for_timeout(250)
    page.get_by_role("menuitem", name="Delete project").click()
    page.wait_for_timeout(400)
    body = page.locator("body").inner_text()
    check("15h project demands type-to-confirm", "to confirm" in body,
          repr([l for l in body.split("\n") if "confirm" in l]))
    confirm_btn = page.get_by_role("button", name="Delete project")
    check("confirm is locked until typed", confirm_btn.is_disabled())
    page.screenshot(path=f"{SHOTS}/97-delete-type-to-confirm.png")

    page.get_by_role("textbox").first.fill("Big Thing")
    page.wait_for_timeout(250)
    check("typing the name unlocks it", confirm_btn.is_enabled())
    confirm_btn.click()
    page.wait_for_timeout(1200)
    check("project is gone",
          not any(p["id"] == big["id"] for p in req("GET", "/projects")))
    check("and it says so", "deleted" in page.locator("body").inner_text().lower())
    check("and returns to the directory", page.url.rstrip("/") == BASE.rstrip("/"),
          page.url)

    b.close()

print(f"\n{'=' * 52}\nPASS {sum(results)}  FAIL {len(results) - sum(results)}")
print("page errors:", errors or "none")
print("native dialogs seen:", dialogs or "none")
