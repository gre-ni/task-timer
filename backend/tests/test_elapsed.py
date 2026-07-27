from datetime import timedelta

from app.models import Session, utcnow


def test_running_elapsed_counts_from_running_since():
    now = utcnow()
    s = Session(accumulated_seconds=10, running_since=now - timedelta(seconds=30))
    # 10 banked + ~30 running
    assert 39 <= s.elapsed_seconds(now) <= 41


def test_paused_elapsed_is_accumulated_only():
    s = Session(accumulated_seconds=120, running_since=None)
    assert s.elapsed_seconds() == 120


def test_abandoned_running_session_keeps_counting():
    # A session started 5 min ago and never stopped still reports the full time.
    started = utcnow() - timedelta(minutes=5)
    s = Session(accumulated_seconds=0, running_since=started)
    assert 299 <= s.elapsed_seconds() <= 301
