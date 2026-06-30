import Button from '../../../../components/ui/Button.jsx'
import Modal from '../../../../components/ui/Modal.jsx'
import StatusBadge from '../../../../components/ui/StatusBadge.jsx'

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0))

const formatDate = (value) => {
  const parsedDate = new Date(value)

  if (Number.isNaN(parsedDate.getTime())) {
    return '-'
  }

  return dateFormatter.format(parsedDate)
}

function PreOrderVerificationModal({
  show = false,
  order = null,
  error = '',
  isSubmitting = false,
  submittingAction = '',
  onClose,
  onReject,
  onVerify,
}) {
  const orderItems = Array.isArray(order?.items) ? order.items : []
  const address = String(order?.address || order?.raw?.ALAMAT_PEMBELI || '').trim()
  const scheduledDate = order?.submittedAt || order?.raw?.TGL_PEMESANAN || ''
  const subtotal = orderItems.reduce(
    (sum, item) => sum + Number(item?.qty || 0) * Number(item?.unitPrice || 0),
    0,
  )
  const resolvedSubtotal = Number(order?.raw?.subtotal || order?.raw?.SUBTOTAL_PENJUALAN || subtotal)

  return (
    <Modal
      show={show}
      onClose={isSubmitting ? undefined : onClose}
      title="Review Pre-Order"
      subtitle="Periksa detail pesanan pelanggan sebelum diverifikasi."
      size="lg"
      maxWidth="860px"
      scrollBody
      contentMaxHeight="calc(100vh - 2rem)"
      footer={(
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4"
          >
            Kembali
          </Button>
          <Button
            variant="danger"
            onClick={onReject}
            disabled={isSubmitting}
            className="px-4"
          >
            {isSubmitting && submittingAction === 'reject_order_modal'
              ? 'Menolak...'
              : 'Tolak'}
          </Button>
          <Button
            variant="primary"
            onClick={onVerify}
            disabled={isSubmitting}
            className="px-4"
          >
            {isSubmitting && submittingAction === 'verify_order_modal'
              ? 'Memverifikasi...'
              : 'Verifikasi Pesanan'}
          </Button>
        </div>
      )}
    >
      <div style={{ maxHeight: 'calc(100vh - 12rem)', overflowY: 'auto', paddingRight: '4px', overflowX: 'hidden' }}>
        {error ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Left column: Data Pemesan */}
          <section className="d-flex flex-column gap-3 rounded border bg-light-subtle p-3">
            <div className="d-flex align-items-center justify-between gap-3 mb-2">
              <div>
                <div className="small text-muted mb-1">ID Penjualan</div>
                <div className="fw-bold text-dark" style={{ fontSize: '1.25rem' }}>
                  {order?.displayOrderId || order?.orderNumber || '-'}
                </div>
              </div>
              <StatusBadge
                active={false}
                inactiveText={order?.statusLabel || 'Menunggu Verifikasi'}
              />
            </div>

            <div className="grid gap-3">
              <div className="rounded border bg-white px-3 py-2">
                <div className="small text-muted mb-1">Pemesan</div>
                <div className="fw-semibold text-dark">
                  {order?.customerName || '-'}
                </div>
              </div>
              <div className="rounded border bg-white px-3 py-2">
                <div className="small text-muted mb-1">Tanggal Pre-Order</div>
                <div className="fw-semibold text-dark">
                  {formatDate(scheduledDate)}
                </div>
              </div>
              <div className="rounded border bg-white px-3 py-2">
                <div className="small text-muted mb-1">Alamat Pemesan</div>
                <div className="text-dark" style={{ fontSize: '0.875rem', lineHeight: '1.5' }}>
                  {address || 'Alamat belum diisi.'}
                </div>
              </div>
            </div>
          </section>

          {/* Right column: Items & Payment Summary */}
          <aside className="space-y-3">
            {/* Section: Item Pesanan */}
            <div className="rounded border bg-white p-3">
              <div className="mb-2.5 d-flex align-items-center justify-between gap-3">
                <div className="fw-semibold text-dark">Item Pesanan</div>
                <span className="badge text-bg-light border px-2 py-1 text-[11px]">
                  {orderItems.length} item
                </span>
              </div>

              <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                {orderItems.map((item, index) => (
                  <div
                    key={item.id || `${order?.id || 'order'}-${index + 1}`}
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

                        {item.category || item.unitPrice ? (
                          <span className="mt-2 inline-flex rounded-pill border px-2 py-1 text-[10px] text-[#6d7686]">
                            {item.category || 'Menu'}{item.unitPrice ? ` - ${formatCurrency(item.unitPrice)}` : ''}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section: Ringkasan Pembayaran */}
            <div className="rounded border bg-white p-3">
              <div className="fw-semibold text-dark mb-2.5">Ringkasan Pembayaran</div>
              <div className="space-y-2 text-sm">
                <div className="d-flex align-items-center justify-between gap-3 text-muted">
                  <span>Subtotal</span>
                  <span>{formatCurrency(resolvedSubtotal)}</span>
                </div>
                <div className="d-flex align-items-center justify-between gap-3 text-muted">
                  <span>Diskon</span>
                  <span>
                    {Number(order?.discountAmount || 0)
                      ? `- ${formatCurrency(order.discountAmount)}`
                      : '-'}
                  </span>
                </div>
                <div className="d-flex align-items-center justify-between gap-3 border-top pt-2 fw-semibold text-dark">
                  <span>Total</span>
                  <span>{formatCurrency(order?.totalPrice)}</span>
                </div>
                <div className="d-flex align-items-center justify-between gap-3 rounded bg-primary-subtle px-3 py-2 fw-semibold text-primary">
                  <span>DP 50%</span>
                  <span>{formatCurrency(order?.downPayment)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </Modal>
  )
}

export default PreOrderVerificationModal
