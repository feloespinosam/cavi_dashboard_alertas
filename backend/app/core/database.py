import os
from collections.abc import AsyncIterator
from typing import Any

from sqlalchemy import text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

from backend.app.core.config import Settings, get_settings

_INCOMPATIBLE_QUERY_PARAMS = ("sslmode", "channel_binding", "ssl")

_POOL_SIZE = 5
_MAX_OVERFLOW = 5
_POOL_TIMEOUT_SECONDS = 30
_POOL_RECYCLE_SECONDS = 300
_CONNECT_TIMEOUT_SECONDS = 15
_COMMAND_TIMEOUT_SECONDS = 30


def build_async_database_url(raw_url: str) -> URL:
    """Normaliza la URL de PostgreSQL para el driver asíncrono asyncpg.

    - Fuerza el drivername `postgresql+asyncpg`.
    - Elimina parámetros de query incompatibles con asyncpg (`sslmode`,
      `channel_binding`, `ssl`). El SSL obligatorio se aplica vía `connect_args`.
    """
    try:
        url = make_url(raw_url.strip())
    except Exception:
        raise ValueError("DATABASE_URL no tiene un formato válido") from None

    if url.get_backend_name() != "postgresql":
        raise ValueError("DATABASE_URL debe apuntar a PostgreSQL")

    url = url.set(drivername="postgresql+asyncpg")
    query = dict(url.query)
    for key in _INCOMPATIBLE_QUERY_PARAMS:
        query.pop(key, None)
    return url.set(query=query)


def _create_engine(settings: Settings) -> AsyncEngine:
    url = build_async_database_url(settings.database_url.get_secret_value())
    connect_args: dict[str, Any] = {
        "ssl": "require",
        "timeout": _CONNECT_TIMEOUT_SECONDS,
        "command_timeout": _COMMAND_TIMEOUT_SECONDS,
        "server_settings": {"application_name": "alteras-dashboard-api"},
    }
    # En Vercel Serverless evitamos retener conexiones entre invocaciones y
    # loops efímeros; el pooler de Neon administra las conexiones activas.
    if os.getenv("VERCEL"):
        return create_async_engine(
            url,
            poolclass=NullPool,
            connect_args=connect_args,
        )
    return create_async_engine(
        url,
        pool_pre_ping=True,
        pool_recycle=_POOL_RECYCLE_SECONDS,
        pool_size=_POOL_SIZE,
        max_overflow=_MAX_OVERFLOW,
        pool_timeout=_POOL_TIMEOUT_SECONDS,
        connect_args=connect_args,
    )


settings = get_settings()
engine = _create_engine(settings)
async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with async_session_factory() as session:
        yield session


async def ping_database(session: AsyncSession) -> None:
    await session.execute(text("SELECT 1"))
