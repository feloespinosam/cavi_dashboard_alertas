import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from backend.app.core.config import (
    PROJECT_ROOT,
    SERVICE_NAME,
    SERVICE_VERSION,
    get_settings,
)
from backend.app.core.database import engine
from backend.app.core.responses import UTF8JSONResponse
from backend.app.routers import alertas, health
from backend.app.schemas.common import RootResponse

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=SERVICE_NAME,
        version=SERVICE_VERSION,
        description="API de solo lectura para el dashboard de alertas.",
        lifespan=lifespan,
        default_response_class=UTF8JSONResponse,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(
        _: Request, exc: StarletteHTTPException
    ) -> UTF8JSONResponse:
        return UTF8JSONResponse(
            status_code=exc.status_code,
            content={"detail": jsonable_encoder(exc.detail)},
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _: Request, exc: RequestValidationError
    ) -> UTF8JSONResponse:
        return UTF8JSONResponse(
            status_code=422,
            content={"detail": jsonable_encoder(exc.errors())},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        _: Request, exc: Exception
    ) -> UTF8JSONResponse:
        logger.error(
            "Error interno no controlado (%s)", type(exc).__name__
        )
        return UTF8JSONResponse(
            status_code=500,
            content={"detail": "Error interno del servidor"},
        )

    app.include_router(health.router, prefix="/api/v1")
    app.include_router(alertas.router, prefix="/api/v1")

    @app.get(
        "/api/v1",
        response_model=RootResponse,
        tags=["salud"],
        summary="Información básica del servicio",
    )
    async def root() -> RootResponse:
        return RootResponse(
            servicio=SERVICE_NAME,
            version=SERVICE_VERSION,
            docs="/docs",
        )

    # Sirve el SPA compilado (frontend/dist) desde el CDN de Vercel. Las rutas
    # de la API siempre tienen prioridad sobre los archivos estáticos.
    frontend_dist = PROJECT_ROOT / "frontend" / "dist"
    if frontend_dist.is_dir():
        app.frontend(
            "/",
            directory=frontend_dist,
            fallback="index.html",
            check_dir=False,
        )

    return app


app = create_app()
