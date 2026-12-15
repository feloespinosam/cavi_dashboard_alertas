import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent

SERVICE_NAME = "Alteras Dashboard API"
SERVICE_VERSION = "1.0.0"


class Settings(BaseSettings):
    """Configuración cargada desde variables de entorno y el `.env` raíz."""

    model_config = SettingsConfigDict(
        # Único .env del proyecto, ubicado en la raíz. En Vercel no existe el
        # archivo: las variables llegan desde Project Settings > Environment Variables.
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_env: str = Field(default="development")
    database_url: SecretStr
    cors_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173"
    )

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: SecretStr) -> SecretStr:
        raw_value = value.get_secret_value().strip()
        if not raw_value:
            raise ValueError("DATABASE_URL no puede estar vacía")
        return SecretStr(raw_value)

    @field_validator("app_env")
    @classmethod
    def validate_app_env(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not normalized:
            raise ValueError("APP_ENV no puede estar vacío")
        return normalized

    @property
    def cors_origins_list(self) -> list[str]:
        origins = [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]
        for env_var in (
            "VERCEL_URL",
            "VERCEL_BRANCH_URL",
            "VERCEL_PROJECT_PRODUCTION_URL",
        ):
            host = os.getenv(env_var, "").strip()
            if not host:
                continue
            origin = (
                host
                if host.startswith(("http://", "https://"))
                else f"https://{host}"
            )
            if origin not in origins:
                origins.append(origin)
        return origins


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
