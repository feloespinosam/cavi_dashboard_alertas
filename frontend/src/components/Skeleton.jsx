export function SkeletonBlock({ width, height, radius, className = '' }) {
  return (
    <span
      className={`skeleton-block ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}

function KpiSkeleton() {
  return (
    <div className="card kpi-card kpi-card--skeleton">
      <div className="kpi-card-top">
        <SkeletonBlock width="38px" height="38px" radius="10px" />
        <SkeletonBlock width="46%" height="12px" radius="6px" />
      </div>
      <SkeletonBlock width="62%" height="30px" radius="8px" />
      <SkeletonBlock width="78%" height="12px" radius="6px" />
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div
      className="dashboard-skeleton"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">
        Cargando información del centro de alertas…
      </span>

      <section className="dashboard-section" aria-hidden="true">
        <div className="section-heading">
          <div>
            <SkeletonBlock width="120px" height="11px" radius="6px" />
            <div className="skeleton-gap">
              <SkeletonBlock width="220px" height="24px" radius="8px" />
            </div>
          </div>
          <SkeletonBlock width="140px" height="14px" radius="6px" />
        </div>
        <div className="kpi-grid">
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
        </div>
      </section>

      <section className="dashboard-section" aria-hidden="true">
        <div className="card">
          <div className="skeleton-header">
            <div>
              <SkeletonBlock width="110px" height="11px" radius="6px" />
              <div className="skeleton-gap">
                <SkeletonBlock width="280px" height="22px" radius="8px" />
              </div>
            </div>
            <SkeletonBlock width="96px" height="26px" radius="999px" />
          </div>
          <div className="skeleton-chart-layout">
            <SkeletonBlock
              width="230px"
              height="230px"
              radius="50%"
              className="skeleton-donut"
            />
            <div className="skeleton-legend">
              {Array.from({ length: 8 }).map((_, index) => (
                <SkeletonBlock
                  key={`legend-skeleton-${index}`}
                  width={index % 2 === 0 ? '100%' : '88%'}
                  height="28px"
                  radius="8px"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-section" aria-hidden="true">
        <div className="card">
          <div className="skeleton-header">
            <div>
              <SkeletonBlock width="120px" height="11px" radius="6px" />
              <div className="skeleton-gap">
                <SkeletonBlock width="320px" height="22px" radius="8px" />
              </div>
            </div>
            <SkeletonBlock width="200px" height="38px" radius="10px" />
          </div>
          <div className="skeleton-table">
            {Array.from({ length: 7 }).map((_, index) => (
              <SkeletonBlock
                key={`table-skeleton-${index}`}
                width="100%"
                height="34px"
                radius="8px"
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
