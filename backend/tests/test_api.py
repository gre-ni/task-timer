def test_meta_exposes_palette(client):
    r = client.get("/meta")
    assert r.status_code == 200
    body = r.json()
    assert any(c["key"] == "sky" for c in body["palette"])
    assert any(i["key"] == "folder" for i in body["icons"])
    assert body["pomodoro_defaults"]["work_minutes"] == 25
    assert body["auth_required"] is False


def test_timestamps_are_serialised_as_utc(client):
    """Bare timestamps are read as local time by JS, shifting every displayed
    time by the client's offset — so the API must state the zone."""
    from datetime import datetime, timedelta, timezone

    pid = client.post("/projects", json={"name": "Zones"}).json()["id"]
    session = client.post(
        "/sessions", json={"project_id": pid, "duration_seconds": 600}
    ).json()

    for field in ("start_time", "end_time", "created_at"):
        value = session[field]
        assert value.endswith("Z") or "+00:00" in value, f"{field} lacks a zone: {value}"
        assert datetime.fromisoformat(value).tzinfo is not None

    # An offset-aware start time is stored as the same instant, not the same
    # wall-clock reading.
    aware = datetime(2026, 7, 27, 22, 14, tzinfo=timezone(timedelta(hours=2)))
    created = client.post(
        "/sessions",
        json={
            "project_id": pid,
            "duration_seconds": 60,
            "start_time": aware.isoformat(),
        },
    ).json()
    assert datetime.fromisoformat(created["start_time"]) == aware


def test_project_icon_defaults_and_validation(client):
    # Omitted icon falls back to the default rather than null.
    plain = client.post("/projects", json={"name": "No icon"}).json()
    assert plain["icon"] == "folder"

    # A curated key is stored as given.
    chosen = client.post("/projects", json={"name": "Climb", "icon": "outdoors"}).json()
    assert chosen["icon"] == "outdoors"

    # An unknown key is rejected back to the default, never persisted.
    bogus = client.post("/projects", json={"name": "Bogus", "icon": "not-an-icon"}).json()
    assert bogus["icon"] == "folder"

    # Updates accept curated keys and ignore junk.
    pid = chosen["id"]
    assert client.patch(f"/projects/{pid}", json={"icon": "music"}).json()["icon"] == "music"
    assert client.patch(f"/projects/{pid}", json={"icon": "nope"}).json()["icon"] == "music"


def test_project_crud_and_totals(client):
    r = client.post("/projects", json={"name": "Novel", "color": "rose"})
    assert r.status_code == 201
    pid = r.json()["id"]
    assert r.json()["total_seconds"] == 0

    # manual add time
    r = client.post(
        "/sessions", json={"project_id": pid, "duration_seconds": 3600}
    )
    assert r.status_code == 201

    r = client.get(f"/projects/{pid}")
    assert r.json()["total_seconds"] == 3600
    assert r.json()["session_count"] == 1


def test_search_and_sort(client):
    client.post("/projects", json={"name": "Zebra", "color": "sky"})
    client.post("/projects", json={"name": "Apple", "color": "rose"})

    r = client.get("/projects", params={"sort": "alpha"})
    names = [p["name"] for p in r.json()]
    assert names == ["Apple", "Zebra"]

    r = client.get("/projects", params={"q": "app"})
    assert [p["name"] for p in r.json()] == ["Apple"]


def test_timer_start_pause_resume_stop(client):
    pid = client.post("/projects", json={"name": "Deep Work"}).json()["id"]

    started = client.post("/timer/start", json={"project_id": pid, "kind": "stopwatch"})
    assert started.status_code == 201
    sid = started.json()["id"]
    assert started.json()["status"] == "running"

    assert client.post(f"/timer/{sid}/pause").json()["status"] == "paused"
    assert client.post(f"/timer/{sid}/resume").json()["status"] == "running"

    stopped = client.post(f"/timer/{sid}/stop")
    assert stopped.json()["status"] == "completed"
    assert stopped.json()["end_time"] is not None


def test_active_session_restore(client):
    started = client.post("/timer/start", json={"kind": "stopwatch"})
    sid = started.json()["id"]

    active = client.get("/timer/active")
    assert active.json()["id"] == sid

    client.post(f"/timer/{sid}/stop")
    assert client.get("/timer/active").json() is None


def test_starting_new_timer_stops_previous(client):
    first = client.post("/timer/start", json={"kind": "stopwatch"}).json()["id"]
    second = client.post("/timer/start", json={"kind": "stopwatch"}).json()["id"]
    assert first != second

    active = client.get("/timer/active").json()
    assert active["id"] == second


def test_session_edit_and_delete(client):
    pid = client.post("/projects", json={"name": "Edit Me"}).json()["id"]
    sid = client.post(
        "/sessions", json={"project_id": pid, "duration_seconds": 600}
    ).json()["id"]

    r = client.patch(f"/sessions/{sid}", json={"duration_seconds": 1200})
    assert r.json()["elapsed_seconds"] == 1200

    assert client.delete(f"/sessions/{sid}").status_code == 204
    assert client.get(f"/projects/{pid}").json()["total_seconds"] == 0
