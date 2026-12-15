from datetime import date, datetime, timezone

from pydantic import BaseModel, ConfigDict, Field, field_serializer


def _format_utc_iso(value: datetime) -> str:
    if value.tzinfo is None:
        utc_value = value.replace(tzinfo=timezone.utc)
    else:
        utc_value = value.astimezone(timezone.utc)

    base = utc_value.strftime("%Y-%m-%dT%H:%M:%S")
    microsecond = utc_value.microsecond
    if not microsecond:
        return f"{base}Z"
    if microsecond % 1000 == 0:
        fraction = f"{microsecond // 1000:03d}"
    else:
        fraction = f"{microsecond:06d}".rstrip("0")
    return f"{base}.{fraction}Z"


def _format_local_naive(value: datetime) -> str:
    base = value.strftime("%Y-%m-%dT%H:%M:%S")
    microsecond = value.microsecond
    if not microsecond:
        return base
    fraction = f"{microsecond:06d}".rstrip("0")
    return f"{base}.{fraction}"


class RangoFechas(BaseModel):
    model_config = ConfigDict(extra="forbid")

    desde: date | None = None
    hasta: date | None = None


class ResumenAlertas(BaseModel):
    model_config = ConfigDict(extra="forbid")

    total_recibidas: int = Field(ge=0)
    total_atendidas: int = Field(ge=0)
    total_pendientes: int = Field(ge=0)
    porcentaje_atencion: float = Field(ge=0, le=100)
    total_fuera_de_turno: int = Field(ge=0)
    total_empleados: int = Field(ge=0)


class EmpleadoAlerta(BaseModel):
    model_config = ConfigDict(extra="forbid")

    empleado: str
    es_agente: bool
    recibidas: int = Field(ge=0)
    atendidas: int = Field(ge=0)
    pendientes: int = Field(ge=0)
    porcentaje_atencion: float = Field(ge=0, le=100)
    porcentaje_participacion: float = Field(ge=0, le=100)
    fuera_de_turno: int = Field(ge=0)


class AlertasPorEmpleadoResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    generado_en: datetime
    rango_fechas: RangoFechas
    resumen: ResumenAlertas
    empleados: list[EmpleadoAlerta]

    @field_serializer("generado_en", when_used="json")
    def serialize_generado_en(self, value: datetime) -> str:
        return _format_utc_iso(value)


class AgrupacionFueraDeTurno(BaseModel):
    model_config = ConfigDict(extra="forbid")

    empleado: str
    total: int = Field(ge=0)
    porcentaje: float = Field(ge=0, le=100)


class FueraDeTurnoDetalle(BaseModel):
    model_config = ConfigDict(extra="forbid")

    criticidad: int | None = None
    placa: str | None = None
    evento: str | None = None
    fecha_alerta: datetime | None = None
    cliente: str | None = None
    producto: str | None = None
    asignado: str
    atendido_por: str
    fecha_atencion: datetime | None = None

    @field_serializer("fecha_alerta", when_used="json")
    def serialize_fecha_alerta(self, value: datetime | None) -> str | None:
        if value is None:
            return None
        return _format_local_naive(value)

    @field_serializer("fecha_atencion", when_used="json")
    def serialize_fecha_atencion(self, value: datetime | None) -> str | None:
        if value is None:
            return None
        return _format_utc_iso(value)


class AlertasFueraDeTurnoResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    generado_en: datetime
    total: int = Field(ge=0)
    regla: str
    por_empleado: list[AgrupacionFueraDeTurno]
    por_asignado: list[AgrupacionFueraDeTurno]
    detalle: list[FueraDeTurnoDetalle]

    @field_serializer("generado_en", when_used="json")
    def serialize_generado_en(self, value: datetime) -> str:
        return _format_utc_iso(value)
