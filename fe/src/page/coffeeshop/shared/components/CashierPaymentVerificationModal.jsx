import { useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import Select from '../../../../components/ui/Select.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

const PAYMENT_METHOD_OPTIONS = [
  { label: 'Tunai', value: 'Tunai' },
  { label: 'QRIS', value: 'QRIS' },
]

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0))

const getProofLink = (...values) =>
  values
    .map((value) => String(value ?? '').trim())
    .find((value) => value !== '') || ''

function PaymentProofLink({ label, value }) {
  if (!value) {
    return (
      <div className="rounded border bg-light-subtle px-3 py-2">
        <div className="small text-muted mb-1">{label}</div>
        <div className="small text-muted">Belum ada link bukti.</div>
      </div>
    )
  }

  return (
    <div className="rounded border bg-light-subtle px-3 py-2 overflow-hidden">
      <div className="small text-muted mb-1">{label}</div>
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="d-flex align-items-center justify-content-between gap-2 fw-semibold text-primary text-decoration-none w-100"
        style={{ minWidth: 0 }}
      >
        <span className="text-truncate flex-grow-1" style={{ fontSize: '13px', minWidth: 0 }}>
          {value}
        </span>
        <i className="bi bi-box-arrow-up-right flex-shrink-0" aria-hidden="true" />
      </a>
    </div>
  )
}

function CashierPaymentVerificationModal({
  show = false,
  order = null,
  paymentMethod = 'Tunai',
  onPaymentMethodChange = undefined,
  onClose = undefined,
  onSubmit = undefined,
  isSubmitting = false,
  error = '',
}) {
  const isPreOrder = order?.type === 'pre_order'
  const isSettlementFlow = order?.status === 'pending_full_confirmation'
  const totalLabel = isPreOrder && !isSettlementFlow ? 'Nominal DP' : 'Total'
  const totalValue = isPreOrder && !isSettlementFlow
    ? Number(order?.downPayment || 0)
    : Number(order?.totalPrice || 0)
  const paymentProofDpLink = getProofLink(order?.paymentProofDpUrl, order?.paymentProofDp)
  const paymentProofLunasLink = getProofLink(order?.paymentProofLunasUrl, order?.paymentProofLunas)

  const isTunai = paymentMethod === 'Tunai'
  const [cashAmount, setCashAmount] = useState('')
  const cashNumeric = Number(cashAmount.replace(/\D/g, '')) || 0
  const changeAmount = isTunai && cashNumeric > 0 ? cashNumeric - totalValue : 0

  const handlePaymentMethodChange = (value) => {
    setCashAmount('')
    onPaymentMethodChange?.(value)
  }

  const handleCashInput = (e) => {
    const raw = e.target.value.replace(/\D/g, '')
    setCashAmount(raw)
  }

  return (
    <Modal
      show={show}
      onClose={isSubmitting ? undefined : onClose}
      title="Verifikasi Pembayaran"
      subtitle="Pastikan transaksi dan metode pembayaran sudah sesuai."
      size="md"
      maxWidth="640px"
      footer={(
        <div className="w-100 d-flex justify-content-end gap-2">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="px-4"
          >
            {isSubmitting ? 'Memverifikasi...' : 'Verifikasi'}
          </Button>
        </div>
      )}
    >
      {error ? (
        <div className="alert alert-danger py-2 mb-3" role="alert">
          {error}
        </div>
      ) : null}

      <div className="rounded border bg-light-subtle p-3 mb-3">
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="small text-muted mb-1">Pelanggan</div>
            <div className="fw-semibold text-dark">{order?.customerName || '-'}</div>
          </div>
          <div className="col-12 col-md-6">
            <div className="small text-muted mb-1">ID Penjualan</div>
            <div className="fw-semibold text-dark">{order?.displayOrderId || order?.orderNumber || '-'}</div>
          </div>
          <div className="col-12 col-md-6">
            <div className="small text-muted mb-1">Jenis Pesanan</div>
            <div className="text-dark">{order?.typeLabel || '-'}</div>
          </div>
          <div className="col-12 col-md-6">
            <div className="small text-muted mb-1">{totalLabel}</div>
            <div className="fw-semibold text-dark">{formatCurrency(totalValue)}</div>
          </div>
        </div>
      </div>

      {isPreOrder ? (
        <div className="rounded border bg-white p-3 mb-3">
          <div className="mb-2 fw-semibold text-dark">Link Bukti Pembayaran</div>
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <PaymentProofLink label="Bukti DP" value={paymentProofDpLink} />
            </div>
            <div className="col-12 col-md-6">
              <PaymentProofLink label="Bukti Pelunasan" value={paymentProofLunasLink} />
            </div>
          </div>
          <div className="mt-2 small text-muted">
            Buka link untuk melihat foto bukti pembayaran yang dikirim customer.
          </div>
        </div>
      ) : null}

      <Select
        id="cashier-verify-payment-method"
        label="Metode Pembayaran"
        value={paymentMethod}
        disabled={isSubmitting}
        onChange={(event) => handlePaymentMethodChange(event.target.value)}
        containerClassName="mb-0"
      >
        {PAYMENT_METHOD_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      {isTunai ? (
        <div className="mt-3">
          <label
            className="text-body-small"
            style={{ fontWeight: 600, display: 'block', marginBottom: '4px' }}
            htmlFor="cash-amount-input"
          >
            Uang Diterima
          </label>
          <input
            id="cash-amount-input"
            type="text"
            inputMode="numeric"
            className="input-field"
            placeholder="Masukkan nominal uang"
            value={cashAmount ? formatCurrency(cashNumeric) : ''}
            onChange={handleCashInput}
            disabled={isSubmitting}
          />
          {cashNumeric > 0 ? (
            <div
              className={`mt-2 rounded px-3 py-2 text-sm font-semibold ${
                changeAmount >= 0
                  ? 'bg-success-subtle text-success border border-success-subtle'
                  : 'bg-danger-subtle text-danger border border-danger-subtle'
              }`}
            >
              {changeAmount >= 0
                ? `Kembalian: ${formatCurrency(changeAmount)}`
                : `Kurang: ${formatCurrency(Math.abs(changeAmount))}`}
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  )
}

export default CashierPaymentVerificationModal
