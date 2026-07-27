from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession

from ..database import get_db
from ..deps import get_current_user
from ..models import Project, Session, User, utcnow
from ..schemas import SessionOut, TimerStart
from .sessions import serialize_session

router = APIRouter(prefix="/timer", tags=["timer"])


def _get_owned_session(db: DBSession, user: User, session_id: int) -> Session:
    session = db.get(Session, session_id)
    if session is None or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.get("/active", response_model=SessionOut | None)
def get_active(
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """The current running/paused session, restored on load so an abandoned
    timer keeps counting from its stored timestamps."""
    session = (
        db.query(Session)
        .filter(
            Session.user_id == user.id,
            Session.status.in_(["running", "paused"]),
        )
        .order_by(Session.start_time.desc())
        .first()
    )
    return serialize_session(session) if session else None


@router.post("/start", response_model=SessionOut, status_code=201)
def start_timer(
    payload: TimerStart,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if payload.project_id is not None:
        project = db.get(Project, payload.project_id)
        if project is None or project.user_id != user.id:
            raise HTTPException(status_code=404, detail="Project not found")

    # Only one active timer at a time: stop any existing running/paused one.
    existing = (
        db.query(Session)
        .filter(Session.user_id == user.id, Session.status.in_(["running", "paused"]))
        .all()
    )
    now = utcnow()
    for s in existing:
        s.accumulated_seconds = s.elapsed_seconds(now)
        s.running_since = None
        s.status = "completed"
        s.end_time = now

    session = Session(
        user_id=user.id,
        project_id=payload.project_id,
        kind=payload.kind,
        status="running",
        start_time=now,
        accumulated_seconds=0,
        running_since=now,
        note=payload.note,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return serialize_session(session)


@router.post("/{session_id}/pause", response_model=SessionOut)
def pause_timer(
    session_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _get_owned_session(db, user, session_id)
    if session.status == "running":
        now = utcnow()
        session.accumulated_seconds = session.elapsed_seconds(now)
        session.running_since = None
        session.status = "paused"
        db.commit()
        db.refresh(session)
    return serialize_session(session)


@router.post("/{session_id}/resume", response_model=SessionOut)
def resume_timer(
    session_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _get_owned_session(db, user, session_id)
    if session.status == "completed":
        raise HTTPException(status_code=400, detail="Session already completed")
    if session.status == "paused":
        session.running_since = utcnow()
        session.status = "running"
        db.commit()
        db.refresh(session)
    return serialize_session(session)


@router.post("/{session_id}/stop", response_model=SessionOut)
def stop_timer(
    session_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _get_owned_session(db, user, session_id)
    if session.status != "completed":
        now = utcnow()
        session.accumulated_seconds = session.elapsed_seconds(now)
        session.running_since = None
        session.status = "completed"
        session.end_time = now
        db.commit()
        db.refresh(session)
    return serialize_session(session)
