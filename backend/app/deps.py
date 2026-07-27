from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session as DBSession

from .config import get_settings
from .database import get_db
from .models import User
from .security import decode_token, hash_password

settings = get_settings()


def get_or_create_default_user(db: DBSession) -> User:
    """The implicit single user used while auth_required is False."""
    user = db.query(User).filter(User.email == settings.default_user_email).first()
    if user is None:
        user = User(
            email=settings.default_user_email,
            hashed_password=hash_password("!local-no-login!"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def get_current_user(
    db: DBSession = Depends(get_db),
    authorization: str | None = Header(default=None),
) -> User:
    # Pass 1: no login gate — everything belongs to the seeded local user.
    if not settings.auth_required:
        return get_or_create_default_user(db)

    # Pass 2: require a valid bearer token.
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated"
        )
    token = authorization.split(" ", 1)[1]
    subject = decode_token(token)
    if subject is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
        )
    user = db.get(User, int(subject))
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found"
        )
    return user
