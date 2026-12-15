from fastapi.responses import JSONResponse


class UTF8JSONResponse(JSONResponse):
    """Respuesta JSON con charset UTF-8 explícito, según el contrato de API."""

    media_type = "application/json; charset=utf-8"
