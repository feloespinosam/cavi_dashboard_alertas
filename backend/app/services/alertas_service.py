from collections import Counter
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.schemas.alertas import (
    AgrupacionFueraDeTurno,
    AlertasFueraDeTurnoResponse,
    AlertasPorEmpleadoResponse,
    EmpleadoAlerta,
    FueraDeTurnoDetalle,
    RangoFechas,
    ResumenAlertas,
)

AGENT_ATTENTION = "Agent Attention"

REGLA_FUERA_DE_TURNO = (
    "Alerta asignada a un empleado y atendida por otro distinto; "
    "si la atiende Agent Attention, el asignado cambia a Agent Attention "
    "y no cuenta como fuera de turno."
)

# `pending_attention` se agrupa por sus tres columnas clave para evitar fan-out
# en el LEFT JOIN con `attended_attention`, usando MIN(asignado).
_PENDING_GROUPED_CTE = """
pendientes_agrupadas AS (
    SELECT
        placa,
        evento,
        fecha_alerta,
        MIN(asignado) AS asignado
    FROM public.pending_attention
    GROUP BY placa, evento, fecha_alerta
)
"""

# Universo consolidado:
#   1. Todas las filas de attended_attention con LEFT JOIN a pendientes agrupadas.
#   2. Todas las filas de pending_attention sin coincidencia en attended_attention
#      por placa + evento + fecha_alerta, contadas como pendientes.
_UNIVERSE_CTE = """
universo AS (
    SELECT
        CASE
            WHEN a.atendido_por = :agent_attention THEN :agent_attention
            WHEN p.placa IS NOT NULL AND p.asignado IS NOT NULL THEN p.asignado
            WHEN a.atendido_por IS NOT NULL THEN a.atendido_por
            ELSE p.asignado
        END AS empleado_asignado,
        CASE
            WHEN a.atendido_por = :agent_attention THEN 'Atendida'
            WHEN p.placa IS NOT NULL THEN 'Pendiente'
            ELSE 'Atendida'
        END AS estado_atencion,
        a.fecha_alerta
    FROM public.attended_attention a
    LEFT JOIN pendientes_agrupadas p
        ON a.placa = p.placa
        AND a.evento = p.evento
        AND a.fecha_alerta = p.fecha_alerta
    UNION ALL
    SELECT
        p.asignado AS empleado_asignado,
        'Pendiente' AS estado_atencion,
        p.fecha_alerta
    FROM public.pending_attention p
    WHERE NOT EXISTS (
        SELECT 1
        FROM public.attended_attention a
        WHERE a.placa = p.placa
          AND a.evento = p.evento
          AND a.fecha_alerta = p.fecha_alerta
    )
)
"""

_ALERTAS_POR_EMPLEADO_SQL = f"""
WITH
{_PENDING_GROUPED_CTE},
{_UNIVERSE_CTE},
agrupado_por_empleado AS (
    SELECT
        empleado_asignado,
        COUNT(*)::bigint AS recibidas,
        COUNT(*) FILTER (WHERE estado_atencion = 'Atendida')::bigint AS atendidas,
        COUNT(*) FILTER (WHERE estado_atencion = 'Pendiente')::bigint AS pendientes
    FROM universo
    GROUP BY empleado_asignado
),
fuera_por_empleado AS (
    SELECT
        a.atendido_por AS empleado,
        COUNT(*)::bigint AS total
    FROM public.attended_attention a
    JOIN pendientes_agrupadas p
        ON a.placa = p.placa
        AND a.evento = p.evento
        AND a.fecha_alerta = p.fecha_alerta
    WHERE p.asignado IS NOT NULL
      AND a.atendido_por <> p.asignado
      AND a.atendido_por <> :agent_attention
    GROUP BY a.atendido_por
)
SELECT
    g.empleado_asignado AS empleado,
    g.recibidas,
    g.atendidas,
    g.pendientes,
    COALESCE(f.total, 0)::bigint AS fuera_de_turno
FROM agrupado_por_empleado g
LEFT JOIN fuera_por_empleado f
    ON f.empleado = g.empleado_asignado
WHERE g.empleado_asignado IS NOT NULL
ORDER BY g.recibidas DESC, g.empleado_asignado ASC
"""

_RESUMEN_ALERTAS_SQL = f"""
WITH
{_PENDING_GROUPED_CTE},
{_UNIVERSE_CTE},
fuera_de_turno AS (
    SELECT COUNT(*)::bigint AS total
    FROM public.attended_attention a
    JOIN pendientes_agrupadas p
        ON a.placa = p.placa
        AND a.evento = p.evento
        AND a.fecha_alerta = p.fecha_alerta
    WHERE p.asignado IS NOT NULL
      AND a.atendido_por <> p.asignado
      AND a.atendido_por <> :agent_attention
)
SELECT
    COUNT(*)::bigint AS total_recibidas,
    COUNT(*) FILTER (WHERE estado_atencion = 'Atendida')::bigint AS total_atendidas,
    COUNT(*) FILTER (WHERE estado_atencion = 'Pendiente')::bigint AS total_pendientes,
    COUNT(DISTINCT empleado_asignado) FILTER (
        WHERE empleado_asignado IS NOT NULL
          AND empleado_asignado <> :agent_attention
    )::bigint AS total_empleados,
    MIN(fecha_alerta)::date AS fecha_desde,
    MAX(fecha_alerta)::date AS fecha_hasta,
    (SELECT total FROM fuera_de_turno)::bigint AS total_fuera_de_turno
FROM universo
"""

_FUERA_DE_TURNO_DETALLE_SQL = f"""
WITH
{_PENDING_GROUPED_CTE},
fuera_de_turno AS (
    SELECT
        a.criticidad,
        a.placa,
        a.evento,
        a.fecha_alerta,
        a.cliente,
        a.producto,
        p.asignado,
        a.atendido_por,
        a.fecha_atencion
    FROM public.attended_attention a
    JOIN pendientes_agrupadas p
        ON a.placa = p.placa
        AND a.evento = p.evento
        AND a.fecha_alerta = p.fecha_alerta
    WHERE p.asignado IS NOT NULL
      AND a.atendido_por <> p.asignado
      AND a.atendido_por <> :agent_attention
)
SELECT
    criticidad,
    placa,
    evento,
    fecha_alerta,
    cliente,
    producto,
    asignado,
    atendido_por,
    fecha_atencion
FROM fuera_de_turno
ORDER BY
    fecha_atencion DESC NULLS LAST,
    placa ASC NULLS LAST,
    evento ASC NULLS LAST,
    fecha_alerta DESC NULLS LAST
"""


def _now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(microsecond=0)


def _porcentaje(parte: int, total: int) -> float:
    if total <= 0:
        return 0.0
    return round(parte / total * 100, 2)


async def get_alertas_por_empleado(
    session: AsyncSession,
) -> AlertasPorEmpleadoResponse:
    params = {"agent_attention": AGENT_ATTENTION}

    empleados_result = await session.execute(
        text(_ALERTAS_POR_EMPLEADO_SQL), params
    )
    empleados_rows = empleados_result.mappings().all()

    resumen_result = await session.execute(text(_RESUMEN_ALERTAS_SQL), params)
    resumen_row = resumen_result.mappings().one()

    total_recibidas = int(resumen_row["total_recibidas"])
    total_atendidas = int(resumen_row["total_atendidas"])
    total_pendientes = int(resumen_row["total_pendientes"])

    empleados = [
        EmpleadoAlerta(
            empleado=str(row["empleado"]),
            es_agente=str(row["empleado"]) == AGENT_ATTENTION,
            recibidas=int(row["recibidas"]),
            atendidas=int(row["atendidas"]),
            pendientes=int(row["pendientes"]),
            porcentaje_atencion=_porcentaje(
                int(row["atendidas"]), int(row["recibidas"])
            ),
            porcentaje_participacion=_porcentaje(
                int(row["recibidas"]), total_recibidas
            ),
            fuera_de_turno=int(row["fuera_de_turno"]),
        )
        for row in empleados_rows
    ]

    return AlertasPorEmpleadoResponse(
        generado_en=_now_utc(),
        rango_fechas=RangoFechas(
            desde=resumen_row["fecha_desde"],
            hasta=resumen_row["fecha_hasta"],
        ),
        resumen=ResumenAlertas(
            total_recibidas=total_recibidas,
            total_atendidas=total_atendidas,
            total_pendientes=total_pendientes,
            porcentaje_atencion=_porcentaje(
                total_atendidas, total_recibidas
            ),
            total_fuera_de_turno=int(resumen_row["total_fuera_de_turno"]),
            total_empleados=int(resumen_row["total_empleados"]),
        ),
        empleados=empleados,
    )


def _agrupar_fuera_de_turno(
    rows: list[Any], campo: str, total: int
) -> list[AgrupacionFueraDeTurno]:
    contador: Counter[str] = Counter()
    for row in rows:
        contador[str(row[campo])] += 1

    agrupaciones = [
        AgrupacionFueraDeTurno(
            empleado=empleado,
            total=cantidad,
            porcentaje=_porcentaje(cantidad, total),
        )
        for empleado, cantidad in contador.items()
    ]
    agrupaciones.sort(key=lambda item: (-item.total, item.empleado))
    return agrupaciones


async def get_alertas_fuera_de_turno(
    session: AsyncSession,
) -> AlertasFueraDeTurnoResponse:
    result = await session.execute(
        text(_FUERA_DE_TURNO_DETALLE_SQL),
        {"agent_attention": AGENT_ATTENTION},
    )
    rows = result.mappings().all()

    total = len(rows)
    detalle = [
        FueraDeTurnoDetalle(
            criticidad=row["criticidad"],
            placa=row["placa"],
            evento=row["evento"],
            fecha_alerta=row["fecha_alerta"],
            cliente=row["cliente"],
            producto=row["producto"],
            asignado=str(row["asignado"]),
            atendido_por=str(row["atendido_por"]),
            fecha_atencion=row["fecha_atencion"],
        )
        for row in rows
    ]

    return AlertasFueraDeTurnoResponse(
        generado_en=_now_utc(),
        total=total,
        regla=REGLA_FUERA_DE_TURNO,
        por_empleado=_agrupar_fuera_de_turno(rows, "atendido_por", total),
        por_asignado=_agrupar_fuera_de_turno(rows, "asignado", total),
        detalle=detalle,
    )
