"""Entrypoint de Vercel para la API FastAPI.

Vercel busca la instancia `app` en la raíz del proyecto (`index.py`, `app.py`,
`main.py`, etc.). La aplicación real vive en `backend/app`, así que agregamos
esa carpeta al `sys.path` para que sus imports internos (`app.*`) funcionen.
"""

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402, F401
