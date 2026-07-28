"""Accumulation stats: the reward loop the product is named after.

Day bucketing happens in the *client's* local day, not UTC. The client passes
its offset, because a session at 00:30 local is 22:30 UTC the day before and
would otherwise land in the wrong bucket — the same class of bug that made
every displayed timestamp wrong before timestamps carried a zone.
"""

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session as DBSession

from ..constants import DEFAULT_ICON
from ..database import get_db
from ..deps import get_current_user
from ..models import Project, Session, User, utcnow
from ..schemas import DayBucket, ProjectTotal, StatsOut

router = APIRouter(tags=["stats"])

MAX_DAYS = 371  # 53 weeks, the contribution grid's width


@router.get("/stats", response_model=StatsOut)
def get_stats(
    days: int = Query(default=MAX_DAYS, ge=1, le=MAX_DAYS),
    # Minutes east of UTC, i.e. -new Date().getTimezoneOffset().
    tz_offset: int = Query(default=0, ge=-840, le=840),
    project_id: Optional[int] = Query(default=None),
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    shift = timedelta(minutes=tz_offset)
    today = (utcnow() + shift).date()
    start_day = today - timedelta(days=days - 1)

    query = db.query(Session).filter(Session.user_id == user.id)
    if project_id is not None:
        query = query.filter(Session.project_id == project_id)
    sessions = query.all()

    now = utcnow()
    per_day: dict[date, int] = {}
    per_project: dict[Optional[int], int] = {}
    total = 0

    for s in sessions:
        seconds = s.elapsed_seconds(now)
        if seconds <= 0:
            continue
        total += seconds
        per_project[s.project_id] = per_project.get(s.project_id, 0) + seconds
        # Attributed to the day the session started; a session spanning
        # midnight counts where the effort began.
        day = (s.start_time.replace(tzinfo=None) + shift).date()
        if start_day <= day <= today:
            per_day[day] = per_day.get(day, 0) + seconds

    buckets = [
        DayBucket(
            date=start_day + timedelta(days=i),
            seconds=per_day.get(start_day + timedelta(days=i), 0),
        )
        for i in range(days)
    ]

    week_start = today - timedelta(days=6)
    month_start = today - timedelta(days=29)
    week_seconds = sum(v for d, v in per_day.items() if d >= week_start)
    month_seconds = sum(v for d, v in per_day.items() if d >= month_start)

    # A streak may end today or yesterday — a day that is still in progress
    # should not break a run the moment it starts.
    current = 0
    cursor = today if per_day.get(today) else today - timedelta(days=1)
    while per_day.get(cursor):
        current += 1
        cursor -= timedelta(days=1)

    longest = run = 0
    previous: Optional[date] = None
    for day in sorted(per_day):
        run = run + 1 if previous is not None and day - previous == timedelta(days=1) else 1
        longest = max(longest, run)
        previous = day

    projects = {p.id: p for p in db.query(Project).filter(Project.user_id == user.id)}
    ranked = [
        ProjectTotal(
            id=pid,
            name=projects[pid].name if pid in projects else "No project",
            color=projects[pid].color if pid in projects else "slate",
            icon=(projects[pid].icon or DEFAULT_ICON) if pid in projects else DEFAULT_ICON,
            seconds=secs,
        )
        for pid, secs in per_project.items()
        if pid is None or pid in projects
    ]
    ranked.sort(key=lambda p: p.seconds, reverse=True)

    return StatsOut(
        days=buckets,
        week_seconds=week_seconds,
        month_seconds=month_seconds,
        total_seconds=total,
        current_streak=current,
        longest_streak=longest,
        best_day_seconds=max(per_day.values(), default=0),
        projects=ranked,
    )
