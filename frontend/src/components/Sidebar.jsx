import { NAV_ITEMS } from '../constants/navigation.js'

function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="40" height="40" rx="11" fill="#F26522" />
      <path
        d="M11.5 29 20 11l8.5 18"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 23.2h8.8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

function NavIcon({ name }) {
  const props = {
    className: 'nav-icon',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  }

  if (name === 'resumen') {
    return (
      <svg {...props}>
        <rect x="4" y="4" width="7" height="7" rx="1.6" />
        <rect x="13" y="4" width="7" height="7" rx="1.6" />
        <rect x="4" y="13" width="7" height="7" rx="1.6" />
        <rect x="13" y="13" width="7" height="7" rx="1.6" />
      </svg>
    )
  }

  if (name === 'distribucion') {
    return (
      <svg {...props}>
        <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12V3.5Z" />
        <path d="M14.5 3.9A8.5 8.5 0 0 1 20.1 9.5h-5.6V3.9Z" />
      </svg>
    )
  }

  if (name === 'empleados') {
    return (
      <svg {...props}>
        <path d="M4.5 6.5h15" />
        <path d="M4.5 12h15" />
        <path d="M4.5 17.5h15" />
        <circle cx="7.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="7.5" cy="12" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="7.5" cy="17.5" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  return (
    <svg {...props}>
      <path d="M7 7h10l-2.6-2.6" />
      <path d="M17 17H7l2.6 2.6" />
      <path d="M17 17V7" />
      <path d="M7 7v10" />
    </svg>
  )
}

function Sidebar({
  open,
  onClose,
  activeSection,
  onNavigate,
}) {
  return (
    <aside
      id="app-sidebar"
      className={`sidebar${open ? ' is-open' : ''}`}
      aria-label="Navegación principal"
    >
      <div className="sidebar-header">
        <a
          className="brand"
          href="#resumen"
          onClick={() => onNavigate('resumen')}
        >
          <BrandMark />
          <span className="brand-text">
            <span className="brand-name">Alteras</span>
            <span className="brand-subtitle">Centro de Alertas</span>
          </span>
        </a>
        <button
          type="button"
          className="sidebar-close"
          onClick={onClose}
          aria-label="Cerrar menú de navegación"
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
            <path d="m6 6 12 12" />
            <path d="m18 6-12 12" />
          </svg>
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Secciones del centro de alertas">
        <p className="nav-heading">Navegación</p>
        <ul className="nav-list">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={`nav-link${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => onNavigate(item.id)}
                >
                  <NavIcon name={item.id} />
                  <span>{item.label}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <p className="sidebar-footer-title">Fuente de datos</p>
        <p className="sidebar-footer-text">API de alertas · FastAPI</p>
        <p className="sidebar-footer-note">
          Horas expresadas en zona Colombia (America/Bogota).
        </p>
      </div>
    </aside>
  )
}

export default Sidebar
