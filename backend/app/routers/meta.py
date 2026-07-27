from fastapi import APIRouter

from ..config import get_settings
from ..constants import PALETTE, POMODORO_DEFAULTS, PROJECT_ICONS
from ..schemas import MetaOut

router = APIRouter(tags=["meta"])


@router.get("/meta", response_model=MetaOut)
def get_meta():
    settings = get_settings()
    return MetaOut(
        palette=PALETTE,
        icons=PROJECT_ICONS,
        pomodoro_defaults=POMODORO_DEFAULTS,
        auth_required=settings.auth_required,
    )
