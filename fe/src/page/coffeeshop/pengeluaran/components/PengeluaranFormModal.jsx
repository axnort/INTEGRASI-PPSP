import { useMemo, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

function getTodayDateValue() {
  return new Date().toISOString().slice(0, 10)
}

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '').replace(/[^\d.,-]/g, '').replace(',', '.')
  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatCurrency(value) {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function createEmptyDetail() {
  return {
    id: '',
    deskripsiPengeluaran: '',
    subtotalPengeluaran: '',
    linkNotaPengeluaran: '',
  }
}

function getFormState(initialData) {
  const details = Array.isArray(initialData?.detailPengeluaran)
    ? initialData.detailPengeluaran.map((detail) => ({
      id: detail?.detailId ?? detail?.id ?? '',
      deskripsiPengeluaran: detail?.deskripsiPengeluaran ?? '',
      subtotalPengeluaran: String(detail?.subtotalPengeluaran ?? ''),
      linkNotaPengeluaran: detail?.linkNotaPengeluaran ?? '',
    }))
    : []

  return {
    tanggalPengeluaran: initialData?.tanggalPengeluaran ?? getTodayDateValue(),
    ketPengeluaran: initialData?.ketPengeluaran ?? '',
    totalPengeluaran: String(initialData?.totalPengeluaran ?? ''),
    detailPengeluaran: details,
  }
}

function PengeluaranFormModal({
  isOpen,
  title,
  submitLabel,
  initialData,
  errorMessage = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => getFormState(initialData))

  const detailTotal = useMemo(
    () => formData.detailPengeluaran.reduce((total, detail) => {
      const subtotal = toNumber(detail.subtotalPengeluaran)
      return total + (Number.isFinite(subtotal) ? subtotal : 0)
    }, 0),
    [formData.detailPengeluaran],
  )

  const hasDetails = formData.detailPengeluaran.length > 0

  const handleHeaderChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleDetailChange = (index, key, value) => {
    setFormData((current) => ({
      ...current,
      detailPengeluaran: current.detailPengeluaran.map((detail, detailIndex) => (
        detailIndex === index
          ? { ...detail, [key]: value }
          : detail
      )),
    }))
  }

  const handleAddDetail = () => {
    setFormData((current) => ({
      ...current,
      detailPengeluaran: [...current.detailPengeluaran, createEmptyDetail()],
    }))
  }

  const handleRemoveDetail = (index) => {
    setFormData((current) => ({
      ...current,
      detailPengeluaran: current.detailPengeluaran.filter((_, detailIndex) => detailIndex !== index),
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(formData)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle="Lengkapi data pengeluaran Coffee Shop di luar pembelian bahan baku."
      size="lg"
      maxWidth="840px"
      footer={(
        <div className="w-100 d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </button>
          <button
            type="submit"
            form="pengeluaran-form"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="pengeluaran-form" onSubmit={handleSubmit}>
        {errorMessage ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <FormInput
              label="Tanggal Pengeluaran"
              name="tanggalPengeluaran"
              type="date"
              value={formData.tanggalPengeluaran}
              onChange={handleHeaderChange}
              required
              disabled={isSubmitting}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12 col-md-6">
            <FormInput
              label="Total Pengeluaran"
              name="totalPengeluaran"
              value={hasDetails ? String(detailTotal) : formData.totalPengeluaran}
              onChange={handleHeaderChange}
              placeholder="Contoh: 75000"
              inputMode="numeric"
              min={0}
              prefix="Rp"
              required={!hasDetails}
              disabled={isSubmitting || hasDetails}
              helperText={hasDetails ? `Total otomatis dari detail: ${formatCurrency(detailTotal)}` : 'Isi total manual jika tanpa detail.'}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12">
            <FormInput
              label="Keterangan"
              name="ketPengeluaran"
              value={formData.ketPengeluaran}
              onChange={handleHeaderChange}
              placeholder="Contoh: Pengeluaran operasional harian"
              disabled={isSubmitting}
              wrapperClassName="mb-0"
            />
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center mt-4 mb-3">
          <div>
            <h6 className="mb-1">Detail Pengeluaran</h6>
            <div className="small text-muted">
              Tambahkan detail jika ingin subtotal dihitung otomatis.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={handleAddDetail}
            disabled={isSubmitting}
          >
            <i className="bi bi-plus-lg me-1"></i>
            Tambah Detail
          </button>
        </div>

        {formData.detailPengeluaran.length === 0 ? (
          <div className="rounded border bg-light-subtle px-3 py-3 text-muted">
            Belum ada detail. Jika dibiarkan kosong, sistem akan menggunakan total pengeluaran manual.
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {formData.detailPengeluaran.map((detail, index) => (
              <div key={detail.id || `detail-${index}`} className="rounded border bg-light-subtle px-3 py-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="fw-semibold text-dark">Detail #{index + 1}</div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleRemoveDetail(index)}
                    disabled={isSubmitting}
                  >
                    Hapus
                  </button>
                </div>

                <div className="row g-3">
                  <div className="col-12">
                    <FormInput
                      label="Deskripsi"
                      name={`detail-deskripsi-${index}`}
                      value={detail.deskripsiPengeluaran}
                      onChange={(event) => handleDetailChange(index, 'deskripsiPengeluaran', event.target.value)}
                      placeholder="Contoh: Beli tisu, galon, atau perlengkapan lain"
                      required
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <FormInput
                      label="Subtotal"
                      name={`detail-subtotal-${index}`}
                      value={detail.subtotalPengeluaran}
                      onChange={(event) => handleDetailChange(index, 'subtotalPengeluaran', event.target.value)}
                      placeholder="Contoh: 25000"
                      inputMode="numeric"
                      min={0}
                      prefix="Rp"
                      required
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <FormInput
                      label="Link Nota"
                      name={`detail-link-${index}`}
                      type="url"
                      value={detail.linkNotaPengeluaran}
                      onChange={(event) => handleDetailChange(index, 'linkNotaPengeluaran', event.target.value)}
                      placeholder="https://contoh.com/nota-pengeluaran.jpg"
                      required
                      disabled={isSubmitting}
                      helperText="Masukkan URL gambar langsung, misalnya .jpg, .jpeg, .png, atau .webp."
                      wrapperClassName="mb-0"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </form>
    </Modal>
  )
}

export default PengeluaranFormModal
