import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import { NAV_ITEMS } from './constants/navigation.js'
import DonutChart from './components/DonutChart.jsx'
import EmpleadosTable from './components/EmpleadosTable.jsx'
import FueraDeTurno from './components/FueraDeTurno.jsx'
import KpiCard from './components/KpiCard.jsx'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import { DashboardSkeleton } from './components/Skeleton.jsx'
import { EmptyState, ErrorState } from './components/States.jsx'
import {
  fetchAlertasFueraDeTurno,
  fetchAlertasPorEmpleado,
  fetchHealth,
} from './services/api.js'
import {
  formatFechaHoraColombia,
  formatNumber,
  formatPercent,
  formatRangoFechas,
} from './utils/format.js'

function App() {
  const [alertas, setAlertas] = useState(null)
  const [fueraDeTurno, setFueraDeTurno] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [health, setHealth] = useState({ state: 'checking', message: '' })
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState(NAV_ITEMS[0].id)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    Promise.all([
      fetchAlertasPorEmpleado(controller.signal),
      fetchAlertasFueraDeTurno(controller.signal),
    ])
      .then(([alertasData, fueraData]) => {
        if (!active) return
        setAlertas(alertasData)
        setFueraDeTurno(fueraData)
        setLoading(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return
        setAlertas(null)
        setFueraDeTurno(null)
        setError(
          requestError?.message ||
            'Ocurrió un error inesperado al cargar la información.',
        )
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [refreshKey])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetchHealth(controller.signal)
      .then((data) => {
        if (!active) return
        if (data?.status === 'ok') {
          setHealth({
            state: 'online',
            message:
              data.base_datos === 'conectada'
                ? 'Base de datos conectada'
                : 'Servicio operativo',
          })
        } else {
          setHealth({
            state: 'offline',
            message: 'El servicio de salud no reportó un estado válido.',
          })
        }
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return
        setHealth({
          state: 'offline',
          message:
            requestError?.message ||
            'No se pudo verificar la conexión con el servicio.',
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [refreshKey])

  useEffect(() => {
    if (!menuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return undefined
    }

    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    const handleChange = (event) => {
      if (event.matches) setMenuOpen(false)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const hasDashboard = !loading && !error && Boolean(alertas)

  useEffect(() => {
    if (!hasDashboard || typeof IntersectionObserver === 'undefined') {
      return undefined
    }

    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id),
    ).filter(Boolean)

    if (sections.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting)
        if (visible.length === 0) return

        const best = visible.reduce((current, candidate) =>
          candidate.intersectionRatio > current.intersectionRatio
            ? candidate
            : current,
        )
        setActiveSection(best.target.id)
      },
      {
        rootMargin: '-15% 0px -55% 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [hasDashboard])

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError('')
    setHealth({ state: 'checking', message: '' })
    setRefreshKey((current) => current + 1)
  }, [])

  const handleNavigate = useCallback((sectionId) => {
    setActiveSection(sectionId)
    setMenuOpen(false)
  }, [])

  const handleCloseMenu = useCallback(() => {
    setMenuOpen(false)
  }, [])

  const handleToggleMenu = useCallback(() => {
    setMenuOpen((current) => !current)
  }, [])

  const rangoTexto = useMemo(
    () => (alertas ? formatRangoFechas(alertas.rango_fechas) : ''),
    [alertas],
  )

  const actualizadoTexto = useMemo(
    () =>
      alertas?.generado_en
        ? formatFechaHoraColombia(alertas.generado_en)
        : '',
    [alertas],
  )

  const kpis = useMemo(() => {
    if (!alertas) return []
    const resumen = alertas.resumen ?? {}
    const totalEmpleados = resumen.total_empleados
    const porcentajeAtencion = resumen.porcentaje_atencion

    return [
      {
        id: 'total',
        label: 'Total alertas recibidas',
        value: formatNumber(resumen.total_recibidas),
        hint:
          totalEmpleados !== null && totalEmpleados !== undefined
            ? `${formatNumber(totalEmpleados)} empleados (sin Agent Attention)`
            : 'Universo consolidado de alertas',
        icon: 'inbox',
        emphasis: true,
      },
      {
        id: 'atendidas',
        label: 'Atendidas',
        value: formatNumber(resumen.total_atendidas),
        hint:
          porcentajeAtencion !== null && porcentajeAtencion !== undefined
            ? `${formatPercent(porcentajeAtencion)} de atención`
            : 'Porcentaje no disponible',
        icon: 'check',
        emphasis: false,
      },
      {
        id: 'pendientes',
        label: 'Pendientes',
        value: formatNumber(resumen.total_pendientes),
        hint: 'Alertas por gestionar',
        icon: 'clock',
        emphasis: false,
      },
      {
        id: 'fuera',
        label: 'Fuera de turno',
        value: formatNumber(resumen.total_fuera_de_turno),
        hint: 'Atendidas por otro empleado',
        icon: 'swap',
        emphasis: false,
      },
    ]
  }, [alertas])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        Saltar al contenido principal
      </a>

      <Sidebar
        open={menuOpen}
        onClose={handleCloseMenu}
        activeSection={activeSection}
        onNavigate={handleNavigate}
      />

      {menuOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Cerrar menú de navegación"
          tabIndex={-1}
          onClick={handleCloseMenu}
        />
      ) : null}

      <div className="app-main">
        <Topbar
          rangoTexto={rangoTexto}
          actualizadoTexto={actualizadoTexto}
          health={health}
          loading={loading}
          onRefresh={handleRetry}
          menuOpen={menuOpen}
          onToggleMenu={handleToggleMenu}
        />

        <main id="contenido" className="app-content" tabIndex={-1}>
          {health.state === 'offline' ? (
            <div className="health-warning" role="status">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M12 4.5 3.8 18.5h16.4L12 4.5Z" />
                <path d="M12 9.5v4.2" />
                <path d="M12 16.3h.01" />
              </svg>
              <p>
                <strong>No se pudo verificar el estado del servicio.</strong>{' '}
                {health.message
                  ? `${health.message}.`
                  : 'El endpoint /api/v1/health no respondió correctamente.'}{' '}
                El panel continúa funcionando con los datos disponibles.
              </p>
            </div>
          ) : null}

          {loading ? <DashboardSkeleton /> : null}

          {!loading && error ? (
            <ErrorState
              title="No se pudo cargar el centro de alertas"
              message={error}
              onRetry={handleRetry}
            />
          ) : null}

          {!loading && !error && !alertas ? (
            <div className="card">
              <EmptyState
                title="Sin información disponible"
                description="No se recibieron datos del servicio de alertas."
              />
            </div>
          ) : null}

          {hasDashboard ? (
            <>
              <section
                id="resumen"
                className="dashboard-section"
                aria-labelledby="resumen-title"
              >
                <div className="section-heading">
                  <div>
                    <p className="section-eyebrow">Panorama general</p>
                    <h2 id="resumen-title" className="section-title">
                      Resumen de alertas
                    </h2>
                  </div>
                  <p className="section-meta">Rango: {rangoTexto}</p>
                </div>
                <div className="kpi-grid">
                  {kpis.map((kpi) => (
                    <KpiCard
                      key={kpi.id}
                      label={kpi.label}
                      value={kpi.value}
                      hint={kpi.hint}
                      icon={kpi.icon}
                      emphasis={kpi.emphasis}
                    />
                  ))}
                </div>
              </section>

              <section id="distribucion" className="dashboard-section">
                <DonutChart empleados={alertas.empleados} />
              </section>

              <section id="empleados" className="dashboard-section">
                <EmpleadosTable empleados={alertas.empleados} />
              </section>

              <section id="fuera-de-turno" className="dashboard-section">
                <FueraDeTurno data={fueraDeTurno} />
              </section>
            </>
          ) : null}
        </main>

        <footer className="app-footer">
          <p className="app-footer-brand">Alteras · Centro de Alertas</p>
          {!loading && !error && actualizadoTexto ? (
            <p className="app-footer-meta">
              Datos generados el {actualizadoTexto} (hora Colombia).
            </p>
          ) : null}
        </footer>
      </div>
    </div>
  )
}

export default App
