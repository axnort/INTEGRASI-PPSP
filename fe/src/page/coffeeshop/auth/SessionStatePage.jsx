function SessionStatePage({
  title,
  description,
  showSpinner = false,
  actionLabel = '',
  onAction = undefined,
}) {
  if (showSpinner) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '50px' }}>
        <p>Memuat...</p>
      </div>
    )
  }

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-slate-50 px-3">
      <div className="text-center text-muted" style={{ maxWidth: '400px' }}>
        {title && <h1 className="h5 fw-semibold text-dark mb-2">{title}</h1>}
        {description && <p className="small text-muted mb-0">{description}</p>}
        {actionLabel ? (
          <button
            type="button"
            onClick={onAction}
            className="btn btn-primary btn-sm mt-3 px-4 py-2"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  )
}

export default SessionStatePage
