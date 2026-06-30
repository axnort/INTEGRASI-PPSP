import { useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

const SATUAN_OPTIONS = [
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'gram', label: 'Gram' },
  { value: 'ons', label: 'Ons' },
  { value: 'liter', label: 'Liter' },
  { value: 'ml', label: 'Mililiter (ml)' },
  { value: 'buah', label: 'Buah' },
  { value: 'pcs', label: 'Pieces (pcs)' },
]

function getFormState(initialData) {
  return {
    namaBahan: initialData?.namaBahan ?? '',
    kuantitiStokBahan: String(initialData?.kuantitiStokBahan ?? ''),
    satuanBahanBaku: initialData?.satuanBahanBaku ?? '',
    hargaBeli: String(initialData?.hargaBeli ?? 0),
  }
}

function BahanBakuFormModal({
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
      subtitle="Lengkapi data bahan baku Coffee Shop."
      size="md"
      maxWidth="560px"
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
            form="bahan-baku-form"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="bahan-baku-form" onSubmit={handleSubmit}>
        {errorMessage ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <div className="row g-3">
          <div className="col-12">
            <FormInput
              label="Nama Bahan"
              name="namaBahan"
              value={formData.namaBahan}
              onChange={handleChange}
              placeholder="Masukkan nama bahan"
              required
              disabled={isSubmitting}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12">
            <div className="d-flex gap-3 align-items-end">
              <div style={{ flex: '1 1 0%' }}>
                <FormInput
                  label="Kuantiti Stok"
                  name="kuantitiStokBahan"
                  value={formData.kuantitiStokBahan}
                  onChange={handleChange}
                  placeholder="Contoh: 12"
                  inputMode="decimal"
                  min={0}
                  required
                  disabled={isSubmitting}
                  wrapperClassName="mb-0"
                />
              </div>
              <div style={{ width: '220px', flex: '0 0 220px' }}>
                <FormSelect
                  label="Satuan"
                  name="satuanBahanBaku"
                  value={formData.satuanBahanBaku}
                  onChange={handleChange}
                  options={SATUAN_OPTIONS}
                  placeholder="Pilih satuan"
                  required
                  disabled={isSubmitting}
                  wrapperClassName="mb-0"
                />
              </div>
            </div>
          </div>
          <div className="col-12">
            <FormInput
              label="Harga Beli"
              name="hargaBeli"
              value={formData.hargaBeli}
              onChange={handleChange}
              placeholder="Contoh: 15000"
              inputMode="numeric"
              min={0}
              prefix="Rp"
              disabled={isSubmitting}
              helperText="Isi 0 jika harga beli belum tersedia."
              wrapperClassName="mb-0"
            />
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default BahanBakuFormModal
