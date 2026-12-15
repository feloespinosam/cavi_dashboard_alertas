import { useMemo, useState } from 'react'
import { formatNumber, formatPercent, toNumber } from '../utils/format.js'
import { EmptyState } from './States.jsx'

const COLUMNS = [
  { key: 'empleado', label: 'Empleado', type: 'text' },
  { key: 'recibidas', label: 'Recibidas', type: 'number' },
  { key: 'atendidas', label: 'Atendidas', type: 'number' },
  { key: 'pendientes', label: 'Pendientes', type: 'number' },
  { key: 'porcentajeAtencion', label: '% de atención', type: 'number' },
]

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function clampPercent(value) {
  return Math.min(100, Math.max(0, toNumber(value)))
}

function resolvePorcentajeAtencion(rawPercent, recibidas, atendidas) {
  const hasRawPercent =
    rawPercent !== null &&
    rawPercent !== undefined &&
    rawPercent !== '' &&
    Number.isFinite(Number(rawPercent))

  if (hasRawPercent) return Number(rawPercent)
  return recibidas > 0 ? (atendidas / recibidas) * 100 : 0
}

function getSortIndicator(isSorted, direction) {
  if (!isSorted) return '↕'
  return direction === 'asc' ? '▲' : '▼'
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  )
}

function EmpleadosTable({ empleados }) {
  const [query, setQuery] = useState('')
  const [sortConfig, setSortConfig] = useState({
    key: 'recibidas',
    direction: 'desc',
  })

  const rows = useMemo(
    () =>
      (Array.isArray(empleados) ? empleados : []).map((item, index) => {
        const empleado =
          typeof item?.empleado === 'string' && item.empleado.trim()
            ? item.empleado
            : 'Sin nombre'
        const recibidas = Math.max(0, toNumber(item?.recibidas))
        const atendidas = Math.max(0, toNumber(item?.atendidas))
        const pendientes = Math.max(0, toNumber(item?.pendientes))
        const porcentajeAtencion = resolvePorcentajeAtencion(
          item?.porcentaje_atencion,
          recibidas,
          atendidas,
        )

        return {
          id: `${empleado}-${index}`,
          empleado,
          esAgente: Boolean(item?.es_agente),
          recibidas,
          atendidas,
          pendientes,
          porcentajeAtencion,
        }
      }),
    [empleados],
  )

  const filteredRows = useMemo(() => {
    const needle = normalizeText(query)
    const base = needle
      ? rows.filter((row) => normalizeText(row.empleado).includes(needle))
      : rows
    const factor = sortConfig.direction === 'asc' ? 1 : -1

    return [...base].sort((a, b) => {
      if (sortConfig.key === 'empleado') {
        return (
          a.empleado.localeCompare(b.empleado, 'es', { sensitivity: 'base' }) *
          factor
        )
      }
      const diff = toNumber(a[sortConfig.key]) - toNumber(b[sortConfig.key])
      if (diff !== 0) return diff * factor
      return a.empleado.localeCompare(b.empleado, 'es')
    })
  }, [rows, query, sortConfig])

  const handleSort = (key) => {
    setSortConfig((current) => {
      if (current.key === key) {
        return {
          key,
          direction: current.direction === 'asc' ? 'desc' : 'asc',
        }
      }
      const column = COLUMNS.find((item) => item.key === key)
      return { key, direction: column?.type === 'text' ? 'asc' : 'desc' }
    })
  }

  const ariaSortFor = (key) => {
    if (sortConfig.key !== key) return 'none'
    return sortConfig.direction === 'asc' ? 'ascending' : 'descending'
  }

  const hasRows = rows.length > 0
  const trimmedQuery = query.trim()

  return (
    <article className="card table-card" aria-labelledby="empleados-title">
      <header className="card-header">
        <div>
          <p className="card-eyebrow">Detalle por empleado</p>
          <h2 id="empleados-title" className="card-title">
            Alertas recibidas y atendidas por empleado
          </h2>
          <p className="card-description">
            Ordena haciendo clic en los encabezados y usa el buscador para
            filtrar por nombre. Agent Attention se destaca con el sello IA.
          </p>
        </div>
        {hasRows ? (
          <span className="badge badge-neutral">
            {formatNumber(rows.length)} empleados
          </span>
        ) : null}
      </header>

      {!hasRows ? (
        <EmptyState
          title="Sin empleados para mostrar"
          description="La API no devolvió información de alertas por empleado para el rango consultado."
        />
      ) : (
        <>
          <div className="table-toolbar">
            <div className="search-field">
              <label className="search-label" htmlFor="empleado-search">
                Buscar empleado
              </label>
              <div className="search-input-wrap">
                <span className="search-icon" aria-hidden="true">
                  <SearchIcon />
                </span>
                <input
                  id="empleado-search"
                  className="search-input"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Nombre del empleado…"
                  autoComplete="off"
                  spellCheck="false"
                />
                {query !== '' ? (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="m7 7 10 10" />
                      <path d="m17 7-10 10" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </div>
            <p className="table-count" role="status" aria-live="polite">
              Mostrando <strong>{formatNumber(filteredRows.length)}</strong> de{' '}
              <strong>{formatNumber(rows.length)}</strong> empleados
            </p>
          </div>

          {filteredRows.length === 0 ? (
            <div className="empty-search">
              <EmptyState
                compact
                title="Sin coincidencias"
                description={`Ningún empleado coincide con “${trimmedQuery}”.`}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setQuery('')}
              >
                Limpiar búsqueda
              </button>
            </div>
          ) : (
            <div
              className="table-scroll table-scroll--employees"
              role="region"
              aria-label="Tabla de alertas por empleado"
              tabIndex={0}
            >
              <table className="data-table empleados-table">
                <caption className="sr-only">
                  Alertas recibidas, atendidas, pendientes y porcentaje de
                  atención por empleado
                </caption>
                <thead>
                  <tr>
                    {COLUMNS.map((column) => {
                      const isSorted = sortConfig.key === column.key
                      return (
                        <th
                          key={column.key}
                          scope="col"
                          className={
                            column.type === 'number'
                              ? 'th-num'
                              : 'th-employee'
                          }
                          aria-sort={ariaSortFor(column.key)}
                        >
                          <button
                            type="button"
                            className={`table-sort-button${isSorted ? ' is-sorted' : ''}`}
                            onClick={() => handleSort(column.key)}
                          >
                            <span>{column.label}</span>
                            <span
                              className="sort-indicator"
                              aria-hidden="true"
                            >
                              {getSortIndicator(
                                isSorted,
                                sortConfig.direction,
                              )}
                            </span>
                          </button>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className={row.esAgente ? 'is-agent-row' : undefined}
                    >
                      <th scope="row" className="cell-employee">
                        <span className="employee-name">{row.empleado}</span>
                        {row.esAgente ? (
                          <span className="badge badge-ia">IA</span>
                        ) : null}
                      </th>
                      <td className="cell-num">
                        {formatNumber(row.recibidas)}
                      </td>
                      <td className="cell-num">
                        {formatNumber(row.atendidas)}
                      </td>
                      <td className="cell-num">
                        {formatNumber(row.pendientes)}
                      </td>
                      <td className="cell-progress">
                        <div className="progress-cell">
                          <span className="progress-value">
                            {formatPercent(row.porcentajeAtencion)}
                          </span>
                          <span
                            className="progress-track"
                            role="progressbar"
                            aria-label={`Porcentaje de atención de ${row.empleado}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(row.porcentajeAtencion * 100) / 100}
                            aria-valuetext={formatPercent(row.porcentajeAtencion)}
                          >
                            <span
                              className="progress-fill"
                              style={{
                                width: `${clampPercent(row.porcentajeAtencion)}%`,
                              }}
                            />
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </article>
  )
}

export default EmpleadosTable
