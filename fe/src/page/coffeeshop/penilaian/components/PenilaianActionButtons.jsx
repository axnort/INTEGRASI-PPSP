function PenilaianButton({
  children,
  type = 'button',
  variant = 'primary',
  className = '',
  ...props
}) {
  const toneClassName =
    variant === 'outline'
      ? 'btn btn-light border text-secondary fw-semibold rounded-pill px-4'
      : 'btn btn-primary fw-semibold rounded-pill px-4'

  return (
    <button
      type={type}
      className={`${toneClassName} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
}

function PenilaianActionButtons({ children, className = '' }) {
  return (
    <div className={`d-flex flex-wrap align-items-center gap-2 ${className}`.trim()}>
      {children}
    </div>
  )
}

export { PenilaianButton, PenilaianActionButtons }
