import { useMemo, useState } from 'react'
import { formatNumber, formatPercent, toNumber } from '../utils/format.js'
import { buildDonutPalette } from '../utils/chart.js'
import { EmptyState } from './States.jsx'

const VIEW_SIZE = 220
const CENTER = VIEW_SIZE / 2
const OUTER_RADIUS = 94
const INNER_RADIUS = 60
const RING_RADIUS = (OUTER_RADIUS + INNER_RADIUS) / 2
const RING_WIDTH = OUTER_RADIUS - INNER_RADIUS

function polarToCartesian(radius, angle) {
  return {
    x: CENTER + radius * Math.cos(angle),
    y: CENTER + radius * Math.sin(angle),
  }
}

function describeArc(startAngle, endAngle) {
  const outerStart = polarToCartesian(OUTER_RADIUS, startAngle)
  const outerEnd = polarToCartesian(OUTER_RADIUS, endAngle)
  const innerEnd = polarToCartesian(INNER_RADIUS, endAngle)
  const innerStart = polarToCartesian(INNER_RADIUS, startAngle)
  const largeArcFlag = endAngle - startAngle > Math.PI ? 1 : 0

  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${OUTER_RADIUS} ${OUTER_RADIUS} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    `A ${INNER_RADIUS} ${INNER_RADIUS} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    'Z',
  ].join(' ')
}

function sliceLabel(segment) {
  return `${segment.empleado}: ${formatNumber(segment.recibidas)} alertas recibidas, ${formatPercent(segment.porcentaje)} de participación`
}

function Top3Insight({ segments }) {
  const top = segments.filter((segment) => segment.recibidas > 0).slice(0, 3)
  if (top.length === 0) return null

  const topShare = top.reduce((sum, segment) => sum + segment.share, 0)

  return (
    <div className="insight-panel">
      <p className="insight-title">Top 3 participación</p>
      <ol className="insight-list">
        {top.map((segment, index) => (
          <li key={segment.id} className="insight-item">
            <span className="insight-rank" aria-hidden="true">
              {index + 1}
            </span>
            <span className="insight-name" title={segment.empleado}>
              {segment.empleado}
            </span>
            <span className="insight-value">
              {formatPercent(segment.porcentaje)}
            </span>
          </li>
        ))}
      </ol>
      <p className="insight-note">
        El top 3 concentra el {formatPercent(topShare)} de las alertas
        recibidas.
      </p>
    </div>
  )
}

function DonutChart({ empleados }) {
  const [hoveredId, setHoveredId] = useState(null)
  const [pinnedId, setPinnedId] = useState(null)

  const { segments, total } = useMemo(() => {
    const list = (Array.isArray(empleados) ? empleados : []).map(
      (item, index) => {
        const empleado =
          typeof item?.empleado === 'string' && item.empleado.trim()
            ? item.empleado
            : 'Sin nombre'
        return {
          id: `${empleado}-${index}`,
          empleado,
          esAgente: Boolean(item?.es_agente),
          recibidas: Math.max(0, toNumber(item?.recibidas)),
          porcentajeApi: item?.porcentaje_participacion,
        }
      },
    )

    const sorted = [...list].sort(
      (a, b) =>
        b.recibidas - a.recibidas ||
        a.empleado.localeCompare(b.empleado, 'es'),
    )
    const totalRecibidas = sorted.reduce(
      (sum, item) => sum + item.recibidas,
      0,
    )
    const palette = buildDonutPalette(sorted.length)

    let cursor = -Math.PI / 2
    const result = sorted.map((item, order) => {
      const share =
        totalRecibidas > 0 ? (item.recibidas / totalRecibidas) * 100 : 0
      const rawPercent = item.porcentajeApi
      const porcentaje =
        rawPercent !== null &&
        rawPercent !== undefined &&
        rawPercent !== '' &&
        Number.isFinite(Number(rawPercent))
          ? Number(rawPercent)
          : share
      const fraction =
        totalRecibidas > 0 ? item.recibidas / totalRecibidas : 0
      const startAngle = cursor
      const endAngle = cursor + fraction * Math.PI * 2
      cursor = endAngle

      return {
        ...item,
        order,
        color: palette[order] || '#D9D9D9',
        porcentaje,
        share,
        fraction,
        startAngle,
        endAngle,
      }
    })

    return { segments: result, total: totalRecibidas }
  }, [empleados])

  const arcSegments = segments.filter((segment) => segment.fraction > 0)
  const onlySegment = arcSegments.length === 1 ? arcSegments[0] : null

  const matchedActive = segments.find((segment) => segment.id === (hoveredId ?? pinnedId))
  const activeSegment = matchedActive || null
  const activeId = activeSegment ? activeSegment.id : null

  const togglePin = (id) => {
    setPinnedId((current) => (current === id ? null : id))
  }

  // Los segmentos son interactivos con puntero, pero el control accesible
  // por teclado y lector de pantalla es la leyenda (evita duplicar paradas).
  const sliceHandlers = (segment) => ({
    onMouseEnter: () => setHoveredId(segment.id),
    onMouseLeave: () =>
      setHoveredId((current) => (current === segment.id ? null : current)),
    onClick: () => togglePin(segment.id),
  })

  const isEmpty = segments.length === 0 || total <= 0

  return (
    <article className="card chart-card" aria-labelledby="donut-title">
      <header className="card-header">
        <div>
          <p className="card-eyebrow">Participación</p>
          <h2 id="donut-title" className="card-title">
            Alertas totales por empleado (%)
          </h2>
          <p className="card-description">
            Distribución de las alertas recibidas sobre el total consolidado,
            con todos los empleados devueltos por la API.
          </p>
        </div>
        {!isEmpty ? (
          <span className="badge badge-neutral">
            {formatNumber(segments.length)} empleados
          </span>
        ) : null}
      </header>

      {isEmpty ? (
        <EmptyState
          title="Sin alertas para distribuir"
          description="La API no devolvió empleados con alertas recibidas en el rango consultado."
        />
      ) : (
        <div className="donut-layout">
          <div className="donut-panel">
            <figure className="donut-figure">
              <div className="donut-chart-wrap">
                <svg
                  className="donut-svg"
                  viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
                  role="group"
                  aria-label="Gráfico de dona con la participación de alertas recibidas por empleado"
                >
                  <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={RING_RADIUS}
                    fill="none"
                    stroke="rgba(217, 217, 217, 0.45)"
                    strokeWidth={RING_WIDTH}
                    aria-hidden="true"
                  />

                  <g aria-hidden="true">
                    {onlySegment ? (
                      <circle
                        className={`donut-slice${activeId === onlySegment.id ? ' is-active' : ''}`}
                        cx={CENTER}
                        cy={CENTER}
                        r={RING_RADIUS}
                        fill="none"
                        stroke={onlySegment.color}
                        strokeWidth={RING_WIDTH}
                        {...sliceHandlers(onlySegment)}
                      />
                    ) : (
                      arcSegments.map((segment) => {
                        const isActive = activeId === segment.id
                        const isDimmed = activeId !== null && !isActive

                        return (
                          <path
                            key={segment.id}
                            className={`donut-slice${isActive ? ' is-active' : ''}${isDimmed ? ' is-dimmed' : ''}`}
                            d={describeArc(
                              segment.startAngle,
                              segment.endAngle,
                            )}
                            fill={segment.color}
                            stroke="#FFFFFF"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                            {...sliceHandlers(segment)}
                          />
                        )
                      })
                    )}
                  </g>
                </svg>

                <div className="donut-center" aria-hidden="true">
                  {activeSegment ? (
                    <>
                      <span className="donut-center-label">
                        {activeSegment.empleado}
                      </span>
                      <span className="donut-center-value">
                        {formatNumber(activeSegment.recibidas)}
                      </span>
                      <span className="donut-center-meta">
                        {formatPercent(activeSegment.porcentaje)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="donut-center-label">Total recibidas</span>
                      <span className="donut-center-value">
                        {formatNumber(total)}
                      </span>
                      <span className="donut-center-meta">
                        {formatNumber(segments.length)} empleados
                      </span>
                    </>
                  )}
                </div>
              </div>

              <figcaption className="donut-caption">
                Pasa el cursor o toca un segmento, o usa la leyenda con el
                teclado para ver el detalle del empleado.
              </figcaption>
            </figure>

            <Top3Insight segments={segments} />
          </div>

          <div className="donut-legend-panel">
            <div className="legend-head" aria-hidden="true">
              <span className="legend-swatch legend-swatch--placeholder" />
              <span>Empleado</span>
              <span className="legend-head-num">Recibidas</span>
              <span className="legend-head-num">Participación</span>
            </div>
            <ul
              className="legend-list"
              aria-label="Participación porcentual por empleado"
            >
              {segments.map((segment) => {
                const isActive = activeId === segment.id
                return (
                  <li key={segment.id}>
                    <button
                      type="button"
                      className={`legend-item${isActive ? ' is-active' : ''}${pinnedId === segment.id ? ' is-pinned' : ''}`}
                      aria-pressed={pinnedId === segment.id}
                      aria-label={sliceLabel(segment)}
                      onMouseEnter={() => setHoveredId(segment.id)}
                      onMouseLeave={() =>
                        setHoveredId((current) =>
                          current === segment.id ? null : current,
                        )
                      }
                      onFocus={() => setHoveredId(segment.id)}
                      onBlur={() =>
                        setHoveredId((current) =>
                          current === segment.id ? null : current,
                        )
                      }
                      onClick={() => togglePin(segment.id)}
                    >
                      <span
                        className="legend-swatch"
                        style={{ backgroundColor: segment.color }}
                        aria-hidden="true"
                      />
                      <span className="legend-name">
                        <span className="legend-name-text">
                          {segment.empleado}
                        </span>
                        {segment.esAgente ? (
                          <span className="badge badge-ia">IA</span>
                        ) : null}
                      </span>
                      <span className="legend-count">
                        {formatNumber(segment.recibidas)}
                      </span>
                      <span className="legend-pct">
                        {formatPercent(segment.porcentaje)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </article>
  )
}

export default DonutChart
