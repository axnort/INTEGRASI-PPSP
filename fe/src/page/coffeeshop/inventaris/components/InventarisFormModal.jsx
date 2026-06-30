import { useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

const STATUS_OPTIONS = [
  { value: 'aktif', label: 'Aktif' },
  { value: 'nonaktif', label: 'Nonaktif' },
]

function normalizeInputDate(value) {
  const rawValue = String(value ?? '').trim()

  if (!rawValue) {
    return ''
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
    return rawValue
  }

  const parsedDate = new Date(rawValue)

  if (Number.isNaN(parsedDate.getTime())) {
    return rawValue
  }

  const year = parsedDate.getFullYear()
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0')
  const day = String(parsedDate.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function normalizeStatus(status) {
  const normalizedStatus = String(status ?? '').trim().toLowerCase()

  if (normalizedStatus === 'aktif') {
    return 'aktif'
  }

  if (normalizedStatus === 'nonaktif' || normalizedStatus === 'tidak aktif') {
    return 'nonaktif'
  }

  return 'nonaktif'
}

function getInventarisFormState(initialData) {
  return {
    namaBarangCoffeeshop: initialData?.namaBarangCoffeeshop ?? '',
    tglBeliBarangCoffeeshop: normalizeInputDate(
      initialData?.tglBeliBarangCoffeeshop,
    ),
    hargaBarangCoffeeshop: String(
      initialData?.hargaBarangCoffeeshop ?? '',
    ),
    jmlBarangCoffeeshop: String(initialData?.jmlBarangCoffeeshop ?? 1),
    statusBarangCoffeeshop: normalizeStatus(
      initialData?.statusBarangCoffeeshop ?? 'aktif',
    ),
  }
}

function InventarisFormModal({
  isOpen,
  title,
  submitLabel,
  initialData,
  errorMessage = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => getInventarisFormState(initialData))

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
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
      subtitle="Lengkapi data inventaris Coffee Shop."
      size="md"
      maxWidth="560px"
      footer={(
        <div
          className="w-100 d-flex justify-content-end gap-2"
        >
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
            form="inventaris-form"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="inventaris-form" onSubmit={handleSubmit}>
        <div className="w-100">
          {errorMessage ? (
            <div className="alert alert-danger py-2 mb-3" role="alert">
              {errorMessage}
            </div>
          ) : null}

          <div className="row g-3">
            <div className="col-12">
              <FormInput
                label="Nama Barang"
                name="namaBarangCoffeeshop"
                value={formData.namaBarangCoffeeshop}
                onChange={handleChange}
                placeholder="Masukkan nama barang"
                required
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="col-12">
              <FormInput
                label="Tanggal Beli"
                type="date"
                name="tglBeliBarangCoffeeshop"
                value={formData.tglBeliBarangCoffeeshop}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="col-12">
              <FormInput
                label="Harga Barang"
                name="hargaBarangCoffeeshop"
                value={formData.hargaBarangCoffeeshop}
                onChange={handleChange}
                placeholder="Contoh: 150000"
                inputMode="numeric"
                min={0}
                prefix="Rp"
                required
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="col-12">
              <FormInput
                label="Jumlah Barang"
                type="number"
                name="jmlBarangCoffeeshop"
                value={formData.jmlBarangCoffeeshop}
                onChange={handleChange}
                min={1}
                required
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="col-12">
              <FormSelect
                label="Status"
                name="statusBarangCoffeeshop"
                value={formData.statusBarangCoffeeshop}
                onChange={handleChange}
                options={STATUS_OPTIONS}
                placeholder={null}
                required
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default InventarisFormModal
