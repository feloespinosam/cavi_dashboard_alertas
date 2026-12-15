"""Entrypoint de Vercel para la API FastAPI.

Se declara en `pyproject.toml` ([tool.vercel] entrypoint = "backend.index:app")
porque Vercel solo autodetecta entrypoints en la raíz, `src/` o `app/`.
Agregamos esta carpeta al `sys.path` para que los imports internos del paquete
(`app.*`) funcionen.
"""

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from backend.app.main import app  # noqa: E402, F401