import {
  formatFechaAlerta,
  formatFechaHoraColombia,
  formatNumber,
  formatPercent,
  toNumber,
} from '../utils/format.js'
import { EmptyState } from './States.jsx'

const DEFAULT_RULE =
  'Alerta asignada a un empleado y atendida por otro distinto; si la atiende Agent Attention, el asignado cambia a Agent Attention y no cuenta como fuera de turno.'

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

function normalizeName(item, fallback) {
  return typeof item?.empleado === 'string' && item.empleado.trim()
    ? item.empleado
    : fallback
}

function BarList({ items, variant, ariaLabel, emptyTitle, emptyDescription }) {
  if (!Array.isArray(items) || items.length === 0) {
    return (
      <EmptyState
        compact
        title={emptyTitle}
        description={emptyDescription}
      />
    )
  }

  return (
    <ul className="bar-list" aria-label={ariaLabel}>
      {items.map((item, index) => {
        const name = normalizeName(item, 'Sin nombre')
        const count = Math.max(0, toNumber(item?.total))
        const rawPercent = item?.porcentaje
        const porcentaje =
          rawPercent !== null &&
          rawPercent !== undefined &&
          rawPercent !== '' &&
          Number.isFinite(Number(rawPercent))
            ? Number(rawPercent)
            : 0
        const width = Math.min(100, Math.max(0, porcentaje))

        return (
          <li key={`${name}-${index}`} className="bar-row">
            <div className="bar-row-head">
              <span className="bar-name" title={name}>
                {name}
              </span>
              <span className="bar-metrics">
                <strong className="bar-count">{formatNumber(count)}</strong>
                <span className="bar-pct">{formatPercent(porcentaje)}</span>
              </span>
            </div>
            <div
              className="bar-track"
              role="progressbar"
              aria-label={`${name}: ${formatNumber(count)} alertas fuera de turno`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(porcentaje * 100) / 100}
              aria-valuetext={`${formatNumber(count)} alertas, ${formatPercent(porcentaje)} del total`}
            >
              <span
                className={`bar-fill bar-fill--${variant}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function DetailTable({ detalle }) {
  if (!Array.isArray(detalle) || detalle.length === 0) {
    return (
      <EmptyState
        compact
        title="Sin registros de detalle"
        description="No hay alertas fuera de turno para listar en el período consultado."
      />
    )
  }

  return (
    <div
      className="table-scroll table-scroll--detail"
      role="region"
      aria-label="Detalle de alertas atendidas fuera de turno"
      tabIndex={0}
    >
      <table className="data-table detail-table">
        <caption className="sr-only">
          Detalle de alertas asignadas a un empleado y atendidas por otro.
          Fechas de alerta en hora local Colombia y fechas de atención
          convertidas a hora Colombia.
        </caption>
        <thead>
          <tr>
            <th scope="col">Empleado asignado</th>
            <th scope="col">Atendido por</th>
            <th scope="col">Placa</th>
            <th scope="col">Evento</th>
            <th scope="col" className="th-center">
              Criticidad
            </th>
            <th scope="col" title="Hora local Colombia (sin zona horaria)">
              Fecha alerta
            </th>
            <th
              scope="col"
              title="Convertida a hora Colombia (America/Bogota)"
            >
              Fecha atención
            </th>
            <th scope="col">Cliente / Producto</th>
          </tr>
        </thead>
        <tbody>
          {detalle.map((item, index) => (
            <tr
              key={`${item?.placa ?? 'sin-placa'}-${item?.evento ?? ''}-${item?.fecha_alerta ?? ''}-${item?.fecha_atencion ?? ''}-${index}`}
            >
              <td className="cell-person">{displayValue(item?.asignado)}</td>
              <td className="cell-person cell-person--strong">
                {displayValue(item?.atendido_por)}
              </td>
              <td>
                <span className="plate-badge">{displayValue(item?.placa)}</span>
              </td>
              <td className="cell-event">{displayValue(item?.evento)}</td>
              <td className="cell-center">
                <span className="badge badge-neutral">
                  {displayValue(item?.criticidad)}
                </span>
              </td>
              <td className="cell-date">
                {formatFechaAlerta(item?.fecha_alerta)}
              </td>
              <td className="cell-date">
                {formatFechaHoraColombia(item?.fecha_atencion)}
              </td>
              <td className="cell-stack">
                <span className="cell-primary">
                  {displayValue(item?.cliente)}
                </span>
                <span className="cell-secondary">
                  {displayValue(item?.producto)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function FueraDeTurno({ data }) {
  const total = Math.max(0, toNumber(data?.total))
  const porEmpleado = Array.isArray(data?.por_empleado)
    ? data.por_empleado
    : []
  const porAsignado = Array.isArray(data?.por_asignado)
    ? data.por_asignado
    : []
  const detalle = Array.isArray(data?.detalle) ? data.detalle : []
  const regla =
    typeof data?.regla === 'string' && data.regla.trim()
      ? data.regla.trim()
      : DEFAULT_RULE

  const hasData =
    total > 0 ||
    porEmpleado.length > 0 ||
    porAsignado.length > 0 ||
    detalle.length > 0

  return (
    <article className="card out-of-turn-card" aria-labelledby="fuera-title">
      <header className="card-header">
        <div>
          <p className="card-eyebrow">Excepciones operativas</p>
          <h2 id="fuera-title" className="card-title">
            Alertas atendidas fuera de turno
          </h2>
          <p className="card-description">
            Alertas que fueron asignadas a un empleado y terminaron siendo
            atendidas por otro.
          </p>
        </div>
        <div
          className="total-badge"
          role="group"
          aria-label={`Total de alertas atendidas fuera de turno: ${formatNumber(total)}`}
        >
          <span className="total-badge-value">{formatNumber(total)}</span>
          <span className="total-badge-label">Total fuera de turno</span>
        </div>
      </header>

      <div className="rule-callout">
        <span className="rule-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 11v5" />
            <path d="M12 7.8h.01" />
          </svg>
        </span>
        <div>
          <p className="rule-title">Regla de negocio</p>
          <p className="rule-text">{regla}</p>
        </div>
      </div>

      {!hasData ? (
        <EmptyState
          title="Sin alertas atendidas fuera de turno"
          description="Todas las alertas fueron atendidas por el empleado asignado o por Agent Attention en el período consultado."
        />
      ) : (
        <>
          <div className="outside-grid">
            <section
              className="outside-panel"
              aria-labelledby="por-empleado-title"
            >
              <header className="panel-header">
                <h3 id="por-empleado-title" className="panel-title">
                  Atendidas fuera de turno por empleado
                </h3>
                <p className="panel-subtitle">
                  Empleado que atendió la alerta
                </p>
              </header>
              <BarList
                items={porEmpleado}
                variant="orange"
                ariaLabel="Alertas fuera de turno agrupadas por empleado que atendió"
                emptyTitle="Sin datos por empleado"
                emptyDescription="No hay agrupación por empleado que atendió."
              />
            </section>

            <section
              className="outside-panel"
              aria-labelledby="por-asignado-title"
            >
              <header className="panel-header">
                <h3 id="por-asignado-title" className="panel-title">
                  Asignadas originalmente a
                </h3>
                <p className="panel-subtitle">
                  Empleado al que estaba asignada la alerta
                </p>
              </header>
              <BarList
                items={porAsignado}
                variant="petrol"
                ariaLabel="Alertas fuera de turno agrupadas por empleado asignado originalmente"
                emptyTitle="Sin datos por asignado"
                emptyDescription="No hay agrupación por empleado asignado."
              />
            </section>
          </div>

          <section className="detail-block" aria-labelledby="detalle-title">
            <header className="panel-header detail-header">
              <div>
                <h3 id="detalle-title" className="panel-title">
                  Detalle de alertas fuera de turno
                </h3>
                <p className="panel-subtitle">
                  Ordenadas por fecha de atención descendente
                </p>
              </div>
              <span className="badge badge-neutral">
                {formatNumber(detalle.length)} registros
              </span>
            </header>
            <DetailTable detalle={detalle} />
          </section>
        </>
      )}
    </article>
  )
}

export default FueraDeTurno
