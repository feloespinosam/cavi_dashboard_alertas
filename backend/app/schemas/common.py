from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: str
    base_datos: str


class ErrorResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    detail: str


class RootResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    servicio: str
    version: str
    docs: str
