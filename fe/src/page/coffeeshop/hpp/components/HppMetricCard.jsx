function HppMetricCard({
  label,
  value,
  helper = '',
  badge = '',
  badgeClassName = 'bg-light text-muted',
  valueClassName = 'text-slate-900',
}) {
  return (
    <div className="h-100 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="d-flex align-items-start justify-content-between flex-wrap gap-2">
        <div className="small text-muted fw-semibold text-uppercase">{label}</div>
        {badge ? (
          <span
            className={`badge rounded-pill ${badgeClassName}`}
            style={{ fontSize: '0.75rem', maxWidth: '100%' }}
          >
            {badge}
          </span>
        ) : null}
      </div>
      <div className={`mt-2 fw-bold ${valueClassName}`} style={{ fontSize: '1.6rem', lineHeight: 1.15 }}>
        {value}
      </div>
      {helper ? <div className="mt-1 small text-muted">{helper}</div> : null}
    </div>
  )
}

export default HppMetricCard
