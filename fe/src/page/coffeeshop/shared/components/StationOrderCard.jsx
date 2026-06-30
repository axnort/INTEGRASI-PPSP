import Button from '../../../../components/ui/Button.jsx'
import StatusBadge from '../../../../components/ui/StatusBadge.jsx'

const statusMetaByValue = {
  pending: {
    badgeClass: 'text-bg-light text-secondary border',
    actionLabel: 'Menunggu Tindak Lanjut',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  verified: {
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
    actionLabel: 'Menunggu Pembayaran',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  rejected: {
    badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle',
    actionLabel: 'Pesanan Ditolak',
    actionVariant: 'danger',
    nextStatus: '',
    disabled: true,
  },
  pending_dp_confirmation: {
    badgeClass: 'bg-warning-subtle text-warning border border-warning-subtle',
    actionLabel: 'Menunggu Konfirmasi DP',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  paid_dp: {
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
    actionLabel: 'Proses Pesanan',
    actionVariant: 'secondary',
    nextStatus: 'processing',
    disabled: false,
  },
  paid: {
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
    actionLabel: 'Proses Pesanan',
    actionVariant: 'secondary',
    nextStatus: 'processing',
    disabled: false,
  },
  processing: {
    badgeClass: 'bg-warning-subtle text-warning border border-warning-subtle',
    actionLabel: 'Pesanan Selesai',
    actionVariant: 'primary',
    nextStatus: 'completed',
    disabled: false,
  },
  awaiting_full_payment: {
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
    actionLabel: 'Menunggu Konfirmasi Kasir',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  pending_full_confirmation: {
    badgeClass: 'bg-warning-subtle text-warning border border-warning-subtle',
    actionLabel: 'Menunggu Konfirmasi Pelunasan',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  full_payment_confirmed: {
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
    actionLabel: 'Siap Menunggu Penyerahan',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  ready: {
    badgeClass: 'bg-success-subtle text-success border border-success-subtle',
    actionLabel: 'Menunggu Proses Lanjut',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  done: {
    badgeClass: 'bg-success-subtle text-success border border-success-subtle',
    actionLabel: 'Pesanan Selesai',
    actionVariant: 'secondary',
    nextStatus: '',
    disabled: true,
  },
  expired: {
    badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle',
    actionLabel: 'Pesanan Kedaluwarsa',
    actionVariant: 'danger',
    nextStatus: '',
    disabled: true,
  },
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const resolveStatusMeta = (status) =>
  statusMetaByValue[String(status ?? '').trim().toLowerCase()] ?? statusMetaByValue.paid

const formatOrderDate = (value) => {
  const parsedDate = new Date(value)

  if (Number.isNaN(parsedDate.getTime())) {
    return '-'
  }

  return dateFormatter.format(parsedDate)
}

function StationOrderCard({
  order,
  station = 'kitchen',
  onAdvanceStatus,
  onCashierAction,
  isSubmitting = false,
  submittingActionId = '',
  isActionDisabled = false,
  readOnly = false,
  readOnlyLabel = 'Status hanya bisa dipantau pada halaman ini.',
  viewMode = 'station',
  cashierActions = [],
}) {
  const baseStatusMeta = resolveStatusMeta(order?.status)
  const statusLabel = String(order?.statusLabel || '').trim() || 'Status'
  const orderItems = Array.isArray(order?.items) ? order.items : []
  const displayOrderId = String(order?.displayOrderId ?? order?.id ?? '-')
  const customerName = String(order?.customerName || 'Pelanggan').trim() || 'Pelanggan'
  const orderTime = formatOrderDate(order?.submittedAt)
  const orderTypeLabel = String(order?.typeLabel || 'Dine In').trim() || 'Dine In'
  const address = String(order?.address || order?.raw?.ALAMAT_PEMBELI || '').trim()
  const statusMeta =
    station === 'waiter'
      ? order?.status === 'ready'
        ? {
            ...baseStatusMeta,
            actionLabel: 'Sajikan',
            actionVariant: 'primary',
            nextStatus: 'done',
            disabled: false,
          }
        : order?.status === 'done'
          ? {
              ...baseStatusMeta,
              actionLabel: 'Pesanan Selesai',
              nextStatus: '',
              disabled: true,
            }
          : {
              ...baseStatusMeta,
              actionLabel: 'Menunggu Pesanan Siap',
              nextStatus: '',
              disabled: true,
            }
      : order?.type === 'pre_order' && order?.status === 'processing'
        ? {
            ...baseStatusMeta,
            actionLabel: 'Selesai Disiapkan',
            nextStatus: 'completed',
          }
        : order?.type === 'pre_order' && order?.status === 'awaiting_full_payment'
          ? {
              ...baseStatusMeta,
              actionLabel: 'Menunggu Konfirmasi Kasir',
              nextStatus: '',
              disabled: true,
            }
          : order?.type === 'pre_order' && order?.status === 'ready'
            ? {
                ...baseStatusMeta,
                actionLabel: 'Menunggu Pengambilan',
                nextStatus: '',
                disabled: true,
              }
            : baseStatusMeta

  const badgeLabel =
    station === 'waiter' && order?.status === 'ready'
      ? order?.type === 'pre_order'
        ? 'Siap Diambil'
        : 'Siap Disajikan'
      : station === 'waiter' && order?.status === 'done'
        ? order?.type === 'pre_order'
          ? 'Diterima / Sudah Diambil'
          : 'Sudah Diserahkan'
        : statusLabel

  const isButtonDisabled = isActionDisabled || statusMeta.disabled || isSubmitting
  const buttonVariant = isButtonDisabled ? 'secondary' : statusMeta.actionVariant || 'primary'

  const handleAdvanceStatus = () => {
    if (isButtonDisabled || typeof onAdvanceStatus !== 'function') {
      return
    }

    onAdvanceStatus(order, statusMeta.nextStatus)
  }

  const showCashierFooter = viewMode === 'cashier'

  return (
    <article className="flex min-h-[540px] w-full flex-col rounded-lg border border-[#d8dee6] bg-white p-3 shadow-sm sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8b98ad]">
            ID Penjualan
          </p>
          <p className="mb-0 text-lg font-bold leading-tight text-[#1b2434]">
            {displayOrderId}
          </p>
        </div>
        <StatusBadge
          active={order?.status === 'ready' || order?.status === 'done'}
          activeText={badgeLabel}
          inactiveText={badgeLabel}
        />
      </div>

      <div className="mt-4 rounded border border-[#edf1f6] bg-[#fafbfd] p-3">
        <span className="badge rounded-pill text-bg-light border px-2 py-1 text-[11px]">
          {orderTypeLabel}
        </span>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b98ad]">
              Pemesan
            </p>
            <p className="mb-0 text-[13px] font-semibold leading-5 text-[#1f2937]">
              {customerName}
            </p>
          </div>

          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b98ad]">
              Waktu
            </p>
            <p className="mb-0 text-[13px] font-semibold leading-5 text-[#1f2937]">
              {orderTime}
            </p>
          </div>
        </div>

        {order?.type === 'pre_order' && address ? (
          <div className="mt-3 rounded bg-white px-3 py-2">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b98ad]">
              Alamat
            </p>
            <p className="mb-0 line-clamp-2 text-[12px] leading-5 text-[#4b5563]">
              {address}
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#edf1f6] pt-3">
        <p className="mb-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8b98ad]">
          Item Pesanan
        </p>
        <span className="badge text-bg-light border px-2 py-1 text-[11px]">
          {orderItems.length} item
        </span>
      </div>

      <div className={`mt-3 flex-1 space-y-2 overflow-y-auto pr-1 ${orderItems.length > 3 ? 'max-h-[220px]' : ''}`}>
        {orderItems.map((item, index) => (
          <div
            key={item.id || `${order?.id || 'order'}-item-${index + 1}`}
            className="rounded border border-[#edf1f6] bg-white px-3 py-2.5"
          >
            <div className="flex items-start gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#edf4fb] text-[11px] font-semibold text-[#265F9C]">
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="mb-0 line-clamp-2 text-[13px] font-semibold leading-5 text-[#1f2937]">
                    {item.name}
                  </p>

                  <span className="badge text-bg-light border px-2 py-1 text-[11px]">
                    {item.qty}x
                  </span>
                </div>

                {item.category ? (
                  <span className="mt-2 inline-flex rounded-pill border px-2 py-1 text-[10px] text-[#6d7686]">
                    {item.category}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showCashierFooter ? (
        cashierActions.length ? (
          <div className="mt-auto pt-4">
            <div className={`mt-0 flex gap-2 ${cashierActions.length === 1 ? 'flex-col' : 'flex-row flex-wrap'}`}>
              {cashierActions.map((action) => {
                const resolvedVariant =
                  action.variant === 'secondary'
                    ? 'danger'
                    : action.variant === 'outline'
                      ? 'outline'
                      : 'primary'

                return (
                  <Button
                    key={action.id}
                    variant={resolvedVariant}
                    size="sm"
                    onClick={() => onCashierAction?.(order, action.id)}
                    disabled={isSubmitting || action.disabled}
                    className="min-h-11 flex-1 whitespace-normal px-3 py-2.5 text-xs font-semibold leading-4 disabled:opacity-70"
                  >
                    {isSubmitting && submittingActionId === action.id && action.loadingLabel
                      ? action.loadingLabel
                      : action.label}
                  </Button>
                )
              })}
            </div>
          </div>
        ) : null
      ) : readOnly ? (
        <div className="mt-auto pt-4">
          <div className="flex min-h-10 items-center rounded border border-[#e4e9f2] bg-[#f8fafc] px-3 text-xs font-medium text-[#64748b]">
            {readOnlyLabel}
          </div>
        </div>
      ) : (
        <div className="mt-auto pt-4">
          <Button
            variant={buttonVariant}
            size="sm"
            onClick={handleAdvanceStatus}
            disabled={isButtonDisabled}
            className="h-10 w-full px-3 text-xs font-semibold disabled:opacity-70"
          >
            {isSubmitting ? 'Menyimpan...' : statusMeta.actionLabel}
          </Button>
        </div>
      )}
    </article>
  )
}

export default StationOrderCard
