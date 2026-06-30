function TopBarPelanggan({
  title,
  subtitle = '',
  // eslint-disable-next-line no-unused-vars
  badge = undefined,
  action = null,
  className = '',
}) {
  return (
    <div className={`customer-topbar flex items-center justify-between gap-3 py-3 ${className}`.trim()}>
      <div className="flex min-w-0 items-center gap-3">
        <div className="customer-topbar__badge flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-[#cbdcf2] bg-white p-1">
          <img src="/logo_school.png" alt="Logo SMK BOPKRI 2" className="h-full w-full object-contain" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[18px] font-semibold leading-tight text-[#162031] sm:text-[20px]">
            {title}
          </div>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-[#7f8795]">{subtitle}</p>
          ) : null}
        </div>
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export default TopBarPelanggan
