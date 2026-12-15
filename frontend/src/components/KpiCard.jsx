function KpiIcon({ name }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  }

  if (name === 'inbox') {
    return (
      <svg {...props}>
        <path d="M4 13.5 6.4 5.8A2 2 0 0 1 8.3 4.4h7.4a2 2 0 0 1 1.9 1.4L20 13.5" />
        <path d="M4 13.5h4.2l1.2 2.5h5.2l1.2-2.5H20v3.7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3.7Z" />
      </svg>
    )
  }

  if (name === 'check') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.3 12.3 2.5 2.5 4.9-5.2" />
      </svg>
    )
  }

  if (name === 'clock') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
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

function KpiCard({ label, value, hint, icon, emphasis = false }) {
  return (
    <article
      className={`card kpi-card${emphasis ? ' kpi-card--emphasis' : ''}`}
    >
      <div className="kpi-card-top">
        <span className="kpi-icon" aria-hidden="true">
          <KpiIcon name={icon} />
        </span>
        <span className="kpi-label">{label}</span>
      </div>
      <p className="kpi-value">{value}</p>
      <p className="kpi-hint">{hint}</p>
    </article>
  )
}

export default KpiCard
