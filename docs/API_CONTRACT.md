# Contrato de API y reglas de negocio — Dashboard de Alertas

## 1. Fuente de datos

Proyecto Neon: `green-poetry-55423355` (rama `production`, base `neondb`).
Tablas:

- `public.attended_attention`: alertas con registro de atención (`atendido_por`, `fecha_atencion`).
- `public.peding_attention`: alertas pendientes asignadas (`asignado`). El nombre tiene el typo original de la fuente.

La consulta base acordada con el usuario es:

```sql
SELECT
    a.criticidad, a.estado, p.asignado, a.placa, a.conductor, a.evento,
    a.fecha_alerta, a.cliente, a.producto, a.categoria, a.valor_mercancia,
    a.ruta, a.fecha_atencion, a.atendido_por,
    CASE WHEN p.placa IS NOT NULL THEN 'Pendiente' ELSE 'Atendida' END AS estado_atencion
FROM public.attended_attention a
LEFT JOIN public.peding_attention p
    ON a.placa = p.placa
    AND a.evento = p.evento
    AND a.fecha_alerta = p.fecha_alerta;
```

## 2. Reglas de negocio acordadas

Para evitar duplicados por llaves repetidas en `peding_attention`, el cruce se hace contra
`peding_attention` agrupada por `(placa, evento, fecha_alerta)` usando `MIN(asignado)`.

### 2.1 Universo consolidado de alertas

El universo del dashboard incluye:

1. **Alertas con registro en `attended_attention`** (cruce LEFT JOIN con pendientes agrupadas).
2. **Alertas que solo están en `peding_attention`** (no existen en `attended_attention` por
   `placa + evento + fecha_alerta`). Se cuentan como alertas recibidas y pendientes.

Para cada alerta consolidada:

- **`empleado_asignado` (asignado efectivo)**:
  1. Si `atendido_por = 'Agent Attention'` → `'Agent Attention'` (excepción: si lo resuelve
     Agent Attention, el asignado cambia a Agent Attention).
  2. Si existe coincidencia en pendientes y `p.asignado` no es nulo → `p.asignado`.
  3. Si tiene registro de atención → `atendido_por`.
  4. Si solo está pendiente → `asignado`.
- **`estado_atencion`**:
  1. Si `atendido_por = 'Agent Attention'` → `'Atendida'` (resuelta por Agent Attention).
  2. Si existe coincidencia en pendientes → `'Pendiente'` (según el CASE de la consulta base).
  3. En cualquier otro caso con registro de atención → `'Atendida'`.
  4. Si solo está pendiente → `'Pendiente'`.

### 2.2 Tabla y pie chart por empleado

Se agrupa por `empleado_asignado`:

- `recibidas`: total de alertas del universo consolidado con ese `empleado_asignado`.
- `atendidas`: alertas con `estado_atencion = 'Atendida'`.
- `pendientes`: alertas con `estado_atencion = 'Pendiente'`.
- `porcentaje_atencion`: `round(atendidas / recibidas * 100, 2)`; si `recibidas = 0` → `0`.
- `porcentaje_participacion`: `round(recibidas / total_recibidas * 100, 2)`.
- `es_agente`: `true` solo para `'Agent Attention'`.

Orden de `empleados`: `recibidas` descendente y luego `empleado` ascendente.

### 2.3 Alertas atendidas fuera de turno

Una alerta cuenta como **atendida fuera de turno** cuando:

- Tiene registro en `attended_attention` y coincide con una pendiente por
  `placa + evento + fecha_alerta` (para obtener `p.asignado`).
- `p.asignado IS NOT NULL`.
- `atendido_por <> p.asignado`.
- `atendido_por <> 'Agent Attention'` (si la resuelve Agent Attention NO es fuera de turno;
  el asignado efectivo pasa a ser Agent Attention).

Agrupaciones devueltas:

- `por_empleado`: agrupado por `atendido_por` (empleado que atendió fuera de su asignación).
  Cada ítem: `{ empleado, total, porcentaje }`, donde `porcentaje = round(total / total_fuera_de_turno * 100, 2)`.
- `por_asignado`: agrupado por `p.asignado` (empleado al que estaba asignada originalmente).
  Mismo formato.
- `detalle`: una fila por alerta fuera de turno, ordenada por `fecha_atencion` descendente.

## 3. Endpoints

Prefijo: `/api/v1`. Base local esperada: `http://127.0.0.1:8000`.
Todos responden `application/json; charset=utf-8`. Sin credenciales en respuestas.

### 3.1 `GET /api/v1/health`

Valida conexión con la base (`SELECT 1`).

```json
{ "status": "ok", "base_datos": "conectada" }
```

Si la base falla: HTTP `503` con `{ "detail": "Base de datos no disponible" }` (sin exponer
credenciales ni stack traces).

### 3.2 `GET /api/v1/alertas-por-empleado`

```json
{
  "generado_en": "2026-12-15T15:00:00Z",
  "rango_fechas": { "desde": "2026-12-04", "hasta": "2026-12-14" },
  "resumen": {
    "total_recibidas": 30072,
    "total_atendidas": 27816,
    "total_pendientes": 2256,
    "porcentaje_atencion": 92.5,
    "total_fuera_de_turno": 2,
    "total_empleados": 27
  },
  "empleados": [
    {
      "empleado": "Agent Attention",
      "es_agente": true,
      "recibidas": 8984,
      "atendidas": 8984,
      "pendientes": 0,
      "porcentaje_atencion": 100.0,
      "porcentaje_participacion": 29.87,
      "fuera_de_turno": 0
    }
  ]
}
```

Notas:

- `total_empleados` cuenta empleados humanos distintos (excluye `Agent Attention`).
- `fuera_de_turno` en cada empleado es el número de alertas que ese empleado (`atendido_por`)
  atendió fuera de turno (misma cifra que `por_empleado[].total` del endpoint 3.3).
- `rango_fechas` se calcula con `MIN(fecha_alerta)` y `MAX(fecha_alerta)` del universo
  consolidado, en formato `YYYY-MM-DD`.
- `generado_en` en UTC ISO 8601.

### 3.3 `GET /api/v1/alertas-fuera-de-turno`

```json
{
  "generado_en": "2026-12-15T15:00:00Z",
  "total": 2,
  "regla": "Alerta asignada a un empleado y atendida por otro distinto; si la atiende Agent Attention, el asignado cambia a Agent Attention y no cuenta como fuera de turno.",
  "por_empleado": [
    { "empleado": "Aristides Antonio Clementh García", "total": 2, "porcentaje": 100.0 }
  ],
  "por_asignado": [
    { "empleado": "Alexis Rene Gonzalez Consuegra", "total": 1, "porcentaje": 50.0 },
    { "empleado": "Dissan Yijad Lozano Costa", "total": 1, "porcentaje": 50.0 }
  ],
  "detalle": [
    {
      "criticidad": 1,
      "placa": "QYO119",
      "evento": "Desvio de Ruta 1KM - Estandar OPL",
      "fecha_alerta": "2026-12-14T08:11:34",
      "cliente": "COLPAPEL TISSUE S.A.S",
      "producto": "PAPEL HIGIENICO",
      "asignado": "Alexis Rene Gonzalez Consuegra",
      "atendido_por": "Aristides Antonio Clementh García",
      "fecha_atencion": "2026-12-14T15:48:06.278Z"
    }
  ]
}
```

- Si no hay casos: `total: 0`, arreglos vacíos.
- `fecha_alerta` es timestamp local sin zona (hora Colombia); `fecha_atencion` es UTC ISO 8601.
- `por_empleado` y `por_asignado`: ordenados por `total` descendente y luego `empleado` ascendente.

### 3.4 `GET /`

Información básica del servicio (`{ "servicio": "...", "version": "...", "docs": "/docs" }`).

## 4. Valores de aceptación con los datos actuales (2026-12-15)

- `total_recibidas`: **30072**
- `total_atendidas`: **27816**
- `total_pendientes`: **2256**
- `porcentaje_atencion`: **92.5**
- `total_empleados`: **27**
- `total_fuera_de_turno`: **2**
- `por_empleado` fuera de turno: **Aristides Antonio Clementh García: 2 (100%)**
- `por_asignado` fuera de turno: **Alexis Rene Gonzalez Consuegra: 1 (50%)**, **Dissan Yijad Lozano Costa: 1 (50%)**
- `rango_fechas`: **2026-12-04** a **2026-12-14**
- `Agent Attention`: **8984 recibidas, 8984 atendidas, 100%**, `es_agente: true`.

Estos valores son de verificación; **no deben estar hardcodeados** en backend ni frontend.

## 5. Configuración y seguridad

- Backend: `DATABASE_URL` y `CORS_ORIGINS` desde el único `.env` raíz (ignorado por git). Mantener
  `.env.example` raíz con placeholders. Nunca imprimir ni devolver `DATABASE_URL`.
- Conexión SQLAlchemy 2.0 asíncrona, `pool_pre_ping=True`, SSL obligatorio.
- CORS permitido por defecto para `http://localhost:5173` y `http://127.0.0.1:5173`.
- Frontend: `VITE_API_URL` (ej. `http://127.0.0.1:8000` en local; relativo `/api/v1` en producción), documentado en `.env.example` raíz.
- Paleta corporativa exclusiva: `#F26522`, `#233742`, `#FFFFFF`, `#D9D9D9` (se permiten
  variaciones de opacidad/tono derivadas de esos colores para gráficas y estados).
