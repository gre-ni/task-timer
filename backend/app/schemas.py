from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Kind = Literal["stopwatch", "pomodoro"]
Status = Literal["running", "paused", "completed"]


# ----- Auth -----
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ----- Projects -----
class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    color: str = "sky"
    icon: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=280)


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    color: Optional[str] = None
    icon: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=280)
    archived: Optional[bool] = None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    color: str
    icon: str
    description: Optional[str]
    archived: bool
    created_at: datetime
    total_seconds: int = 0
    session_count: int = 0


# ----- Sessions -----
class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: Optional[int]
    kind: Kind
    status: Status
    start_time: datetime
    end_time: Optional[datetime]
    note: Optional[str]
    created_at: datetime
    elapsed_seconds: int


class SessionManualCreate(BaseModel):
    """Add time to a project manually — logged as a completed session."""
    project_id: Optional[int] = None
    kind: Kind = "stopwatch"
    duration_seconds: int = Field(gt=0)
    start_time: Optional[datetime] = None
    note: Optional[str] = None


class SessionUpdate(BaseModel):
    project_id: Optional[int] = None
    duration_seconds: Optional[int] = Field(default=None, gt=0)
    start_time: Optional[datetime] = None
    note: Optional[str] = None
    # allow clearing project explicitly
    clear_project: bool = False


# ----- Timer -----
class TimerStart(BaseModel):
    project_id: Optional[int] = None
    kind: Kind = "stopwatch"
    note: Optional[str] = None


# ----- Meta -----
class PaletteColor(BaseModel):
    key: str
    label: str
    hex: str


class ProjectIcon(BaseModel):
    key: str
    label: str


class MetaOut(BaseModel):
    palette: list[PaletteColor]
    icons: list[ProjectIcon]
    pomodoro_defaults: dict
    auth_required: bool
