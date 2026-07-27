from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./task_timer.db"
    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 43200  # 30 days
    # Pass 1: no login gate. Flip to true in Pass 2 to require JWT auth.
    auth_required: bool = False
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Email of the implicit user used while auth_required is False.
    default_user_email: str = "you@local"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
