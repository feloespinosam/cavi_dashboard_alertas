export function EmptyState({ title, description, compact = false }) {
  return (
    <div
      className={`empty-state${compact ? ' empty-state--compact' : ''}`}
      role="status"
    >
      <span className="empty-state-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <path d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5v-9Z" />
          <path d="M4.4 7.7 12 11.5l7.6-3.8" />
          <path d="M12 11.5V20" />
        </svg>
      </span>
      <p className="empty-state-title">{title}</p>
      {description ? (
        <p className="empty-state-text">{description}</p>
      ) : null}
    </div>
  )
}

export function ErrorState({ title, message, onRetry, retrying = false }) {
  return (
    <div className="error-state card" role="alert">
      <span className="error-state-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5.5" />
          <path d="M12 16.2h.01" />
        </svg>
      </span>
      <div className="error-state-body">
        <h2 className="error-state-title">{title}</h2>
        <p className="error-state-text">{message}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onRetry}
          disabled={retrying}
        >
          <svg
            className={retrying ? 'spin' : undefined}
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
          <span>{retrying ? 'Reintentando…' : 'Reintentar'}</span>
        </button>
      </div>
    </div>
  )
}
