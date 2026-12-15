# Frontend — Alteras Centro de Alertas

Aplicación React 19 + Vite para visualizar alertas operativas. Consume la API
FastAPI configurada en `VITE_API_URL` (por defecto `http://127.0.0.1:8000`) y
solo usa la paleta corporativa `#F26522`, `#233742`, `#FFFFFF` y `#D9D9D9`
(con mezclas y opacidades derivadas), sin dependencias de UI externas.

## Comandos

```powershell
npm.cmd install
npm.cmd run dev       # http://127.0.0.1:5173
npm.cmd run build     # genera dist/
npm.cmd run lint      # oxlint
```

Configuración opcional en el `.env` de la raíz (ver `../.env.example`):

```text
VITE_API_URL=http://127.0.0.1:8000
```

## Estructura

- `src/App.jsx`: carga de datos, estado global, KPIs y orquestación de secciones.
- `src/components/DonutChart.jsx`: dona SVG con centro dinámico; la leyenda es el control accesible por teclado.
- `src/components/EmpleadosTable.jsx`: tabla con búsqueda sin tildes y ordenamiento accesible.
- `src/components/FueraDeTurno.jsx`: totales, barras, asignado original y detalle.
- `src/services/api.js`: cliente `fetch` con timeout, abort y errores normalizados.
- `src/utils/format.js`: formateo es-CO y validación estricta de fechas (hora local Colombia vs UTC).
- `src/utils/chart.js`: tonos derivados de la paleta para la dona.

Las pruebas de UI y E2E se ejecutan desde `tests/` (ver README raíz).
