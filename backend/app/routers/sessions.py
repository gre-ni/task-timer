from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession

from ..database import get_db
from ..deps import get_current_user
from ..models import Project, Session, User, to_naive_utc, utcnow
from ..schemas import SessionManualCreate, SessionOut, SessionUpdate

router = APIRouter(tags=["sessions"])


def serialize_session(s: Session) -> SessionOut:
    return SessionOut(
        id=s.id,
        project_id=s.project_id,
        kind=s.kind,
        status=s.status,
        start_time=s.start_time,
        end_time=s.end_time,
        note=s.note,
        created_at=s.created_at,
        elapsed_seconds=s.elapsed_seconds(),
    )


def _check_project(db: DBSession, user: User, project_id: int | None) -> None:
    if project_id is None:
        return
    project = db.get(Project, project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Project not found")


@router.get("/projects/{project_id}/sessions", response_model=list[SessionOut])
def list_project_sessions(
    project_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _check_project(db, user, project_id)
    sessions = (
        db.query(Session)
        .filter(Session.user_id == user.id, Session.project_id == project_id)
        .order_by(Session.start_time.desc())
        .all()
    )
    return [serialize_session(s) for s in sessions]


@router.post("/sessions", response_model=SessionOut, status_code=201)
def create_manual_session(
    payload: SessionManualCreate,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _check_project(db, user, payload.project_id)
    start = to_naive_utc(
        payload.start_time or (utcnow() - timedelta(seconds=payload.duration_seconds))
    )
    session = Session(
        user_id=user.id,
        project_id=payload.project_id,
        kind=payload.kind,
        status="completed",
        start_time=start,
        accumulated_seconds=payload.duration_seconds,
        running_since=None,
        end_time=start + timedelta(seconds=payload.duration_seconds),
        note=payload.note,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return serialize_session(session)


def _get_owned_session(db: DBSession, user: User, session_id: int) -> Session:
    session = db.get(Session, session_id)
    if session is None or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.patch("/sessions/{session_id}", response_model=SessionOut)
def update_session(
    session_id: int,
    payload: SessionUpdate,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _get_owned_session(db, user, session_id)

    if payload.clear_project:
        session.project_id = None
    elif payload.project_id is not None:
        _check_project(db, user, payload.project_id)
        session.project_id = payload.project_id

    if payload.start_time is not None:
        session.start_time = to_naive_utc(payload.start_time)
    if payload.note is not None:
        session.note = payload.note or None
    if payload.duration_seconds is not None:
        # Editing duration only makes sense on a finalized (non-running) session.
        session.accumulated_seconds = payload.duration_seconds
        session.running_since = None
        session.status = "completed"
        session.end_time = session.start_time + timedelta(
            seconds=payload.duration_seconds
        )

    db.commit()
    db.refresh(session)
    return serialize_session(session)


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(
    session_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _get_owned_session(db, user, session_id)
    db.delete(session)
    db.commit()
