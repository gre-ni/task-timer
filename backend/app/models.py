from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def to_naive_utc(dt: datetime) -> datetime:
    """Normalise an inbound datetime to the naive-UTC form the DB stores.

    A client may send an offset-aware time ("…T22:14:00+02:00"); persisting its
    wall-clock part verbatim would silently record the wrong instant.
    """
    if dt.tzinfo is None:
        return dt
    return dt.astimezone(timezone.utc).replace(tzinfo=None)


def _aware(dt: datetime | None) -> datetime | None:
    """SQLite drops tzinfo on round-trip; treat naive stored values as UTC."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    projects: Mapped[list[Project]] = relationship(back_populates="user")
    sessions: Mapped[list[Session]] = relationship(back_populates="user")


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    color: Mapped[str] = mapped_column(String(30), default="sky")
    # Semantic icon key from constants.PROJECT_ICONS; NULL means the default.
    icon: Mapped[str | None] = mapped_column(String(40), nullable=True)
    description: Mapped[str | None] = mapped_column(String(280), nullable=True)
    archived: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    user: Mapped[User] = relationship(back_populates="projects")
    sessions: Mapped[list[Session]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


class Session(Base):
    """A single tracked interval.

    Elapsed time is always derivable from timestamps, so abandoning a running
    timer never loses time:
        elapsed = accumulated_seconds + (now - running_since  if running_since)
    """

    __tablename__ = "sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    project_id: Mapped[int | None] = mapped_column(
        ForeignKey("projects.id"), nullable=True, index=True
    )
    kind: Mapped[str] = mapped_column(String(20), default="stopwatch")  # stopwatch|pomodoro
    status: Mapped[str] = mapped_column(String(20), default="running")  # running|paused|completed

    start_time: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    # Seconds banked from finished run segments (before the current running_since).
    accumulated_seconds: Mapped[int] = mapped_column(Integer, default=0)
    # When set, the timer is actively counting from this instant.
    running_since: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    end_time: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    user: Mapped[User] = relationship(back_populates="sessions")
    project: Mapped[Project | None] = relationship(back_populates="sessions")

    def elapsed_seconds(self, now: datetime | None = None) -> int:
        now = now or utcnow()
        total = self.accumulated_seconds
        running_since = _aware(self.running_since)
        if running_since is not None:
            total += int((now - running_since).total_seconds())
        return max(total, 0)
