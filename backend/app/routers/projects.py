from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session as DBSession

from ..constants import DEFAULT_ICON, ICON_KEYS, PALETTE_KEYS
from ..database import get_db
from ..deps import get_current_user
from ..models import Project, Session, User, utcnow
from ..schemas import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])

Sort = Literal["alpha", "time_desc", "time_asc", "color", "recent"]


def _totals_map(db: DBSession, user_id: int) -> dict[int, tuple[int, int]]:
    """project_id -> (total_seconds, session_count) across completed + live sessions."""
    now = utcnow()
    rows = (
        db.query(Session)
        .filter(Session.user_id == user_id, Session.project_id.isnot(None))
        .all()
    )
    out: dict[int, tuple[int, int]] = {}
    for s in rows:
        secs, count = out.get(s.project_id, (0, 0))
        out[s.project_id] = (secs + s.elapsed_seconds(now), count + 1)
    return out


def _serialize(p: Project, totals: dict[int, tuple[int, int]]) -> ProjectOut:
    secs, count = totals.get(p.id, (0, 0))
    return ProjectOut(
        id=p.id,
        name=p.name,
        color=p.color,
        icon=p.icon or DEFAULT_ICON,
        description=p.description,
        archived=p.archived,
        created_at=p.created_at,
        total_seconds=secs,
        session_count=count,
    )


@router.get("", response_model=list[ProjectOut])
def list_projects(
    q: Optional[str] = Query(default=None),
    sort: Sort = "recent",
    include_archived: bool = False,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Project).filter(Project.user_id == user.id)
    if not include_archived:
        query = query.filter(Project.archived.is_(False))
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(Project.name.ilike(like), Project.description.ilike(like))
        )
    projects = query.all()
    totals = _totals_map(db, user.id)
    items = [_serialize(p, totals) for p in projects]

    if sort == "alpha":
        items.sort(key=lambda p: p.name.lower())
    elif sort == "time_desc":
        items.sort(key=lambda p: p.total_seconds, reverse=True)
    elif sort == "time_asc":
        items.sort(key=lambda p: p.total_seconds)
    elif sort == "color":
        order = {c: i for i, c in enumerate(PALETTE_KEYS)}
        items.sort(key=lambda p: (order.get(p.color, 999), p.name.lower()))
    else:  # recent
        items.sort(key=lambda p: p.created_at, reverse=True)
    return items


@router.post("", response_model=ProjectOut, status_code=201)
def create_project(
    payload: ProjectCreate,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    color = payload.color if payload.color in PALETTE_KEYS else "sky"
    icon = payload.icon if payload.icon in ICON_KEYS else DEFAULT_ICON
    project = Project(
        user_id=user.id,
        name=payload.name.strip(),
        color=color,
        icon=icon,
        description=(payload.description or None),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _serialize(project, {})


def _get_owned_project(db: DBSession, user: User, project_id: int) -> Project:
    project = db.get(Project, project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _get_owned_project(db, user, project_id)
    return _serialize(project, _totals_map(db, user.id))


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _get_owned_project(db, user, project_id)
    if payload.name is not None:
        project.name = payload.name.strip()
    if payload.color is not None and payload.color in PALETTE_KEYS:
        project.color = payload.color
    if payload.icon is not None and payload.icon in ICON_KEYS:
        project.icon = payload.icon
    if payload.description is not None:
        project.description = payload.description or None
    if payload.archived is not None:
        project.archived = payload.archived
    db.commit()
    db.refresh(project)
    return _serialize(project, _totals_map(db, user.id))


@router.delete("/{project_id}", status_code=204)
def delete_project(
    project_id: int,
    db: DBSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _get_owned_project(db, user, project_id)
    db.delete(project)
    db.commit()
