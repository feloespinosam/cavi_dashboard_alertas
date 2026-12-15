from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import get_session
from backend.app.schemas.alertas import (
    AlertasFueraDeTurnoResponse,
    AlertasPorEmpleadoResponse,
)
from backend.app.services import alertas_service

router = APIRouter(tags=["alertas"])


@router.get(
    "/alertas-por-empleado",
    response_model=AlertasPorEmpleadoResponse,
    summary="Resumen consolidado de alertas agrupado por empleado",
)
async def alertas_por_empleado(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> AlertasPorEmpleadoResponse:
    return await alertas_service.get_alertas_por_empleado(session)


@router.get(
    "/alertas-fuera-de-turno",
    response_model=AlertasFueraDeTurnoResponse,
    summary="Alertas asignadas a un empleado y atendidas por otro",
)
async def alertas_fuera_de_turno(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> AlertasFueraDeTurnoResponse:
    return await alertas_service.get_alertas_fuera_de_turno(session)
