function MenuIcon({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      {open ? (
        <>
          <path d="m6 6 12 12" />
          <path d="m18 6-12 12" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17" />
      <path d="M8 3.5v3" />
      <path d="M16 3.5v3" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}

function RefreshIcon({ spinning }) {
  return (
    <svg
      className={spinning ? 'spin' : undefined}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4.5V11h-6.5" />
    </svg>
  )
}

const HEALTH_LABELS = {
  online: 'Servicio conectado',
  checking: 'Verificando servicio…',
  offline: 'Servicio sin verificar',
}

function Topbar({
  rangoTexto,
  actualizadoTexto,
  health,
  loading,
  onRefresh,
  menuOpen,
  onToggleMenu,
}) {
  const healthState = health?.state || 'checking'

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-button"
          aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
          onClick={onToggleMenu}
        >
          <MenuIcon open={menuOpen} />
        </button>
        <div className="topbar-titles">
          <p className="topbar-eyebrow">Panel operativo</p>
          <h1 className="topbar-title">Centro de Alertas</h1>
        </div>
      </div>

      <div className="topbar-meta">
        <div className="meta-item">
          <span className="meta-icon" aria-hidden="true">
            <CalendarIcon />
          </span>
          <div className="meta-text">
            <span className="meta-label">Rango de datos</span>
            <span className="meta-value">
              {loading ? 'Cargando…' : rangoTexto || 'Sin rango'}
            </span>
          </div>
        </div>

        <div className="meta-item">
          <span className="meta-icon" aria-hidden="true">
            <ClockIcon />
          </span>
          <div className="meta-text">
            <span className="meta-label">
              Última actualización (hora Colombia)
            </span>
            <span className="meta-value">
              {loading
                ? 'Actualizando…'
                : actualizadoTexto || 'No disponible'}
            </span>
          </div>
        </div>

        <div
          className={`status-pill status-pill--${healthState}`}
          role="status"
          aria-live="polite"
          title={health?.message || undefined}
        >
          <span className="status-dot" aria-hidden="true" />
          <span>{HEALTH_LABELS[healthState] || HEALTH_LABELS.checking}</span>
        </div>

        <button
          type="button"
          className="btn btn-primary refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshIcon spinning={loading} />
          <span>{loading ? 'Actualizando…' : 'Actualizar'}</span>
        </button>
      </div>
    </header>
  )
}

export default Topbar
