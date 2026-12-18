from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Server-side configuration loaded from environment variables or backend/.env."""

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    cors_origins: str = (
        "http://localhost:5173,http://localhost:5180,"
        "http://127.0.0.1:5173,http://127.0.0.1:5180"
    )
    request_timeout_seconds: float = 15.0

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_service_role_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
