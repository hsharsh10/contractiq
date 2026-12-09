from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ai_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-4-hydrogen"
    gemini_embedding_model: str = "gemini-embedding-001"

    max_file_size_mb: int = 20
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def is_ai_configured(self) -> bool:
        return bool(self.gemini_api_key.strip())

    def active_model_name(self) -> str:
        return self.gemini_model


@lru_cache
def get_settings() -> Settings:
    return Settings()
