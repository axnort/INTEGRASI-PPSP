import { useEffect, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

function StokMenuFormModal({
  isOpen,
  title,
  submitLabel,
  selectedMenu,
  initialData,
  errorMessage = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    date: '',
    estimate: '',
  })

  useEffect(() => {
    if (!isOpen) {
      return
    }

    setForm({
      date: String(initialData?.tanggal ?? '').slice(0, 10),
      estimate:
        initialData?.jumlahStok !== undefined && initialData?.jumlahStok !== null
          ? String(initialData.jumlahStok)
          : '',
    })
  }, [initialData, isOpen])

  const handleChange = (key) => (event) => {
    setForm((previous) => ({
      ...previous,
      [key]: event.target.value,
    }))
  }

  const footer = (
    <>
      <button
        type="button"
        className="btn btn-light border"
        onClick={onClose}
        disabled={isSubmitting}
      >
        Batal
      </button>
      <button
        type="button"
        className="btn btn-primary"
        disabled={isSubmitting}
        onClick={() => {
          onSubmit?.({
            id: initialData?.stockMenuId ?? null,
            date: form.date,
            estimate: form.estimate,
          })
        }}
      >
        {isSubmitting ? 'Menyimpan...' : submitLabel}
      </button>
    </>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle="Lengkapi tanggal dan jumlah stok menu."
      maxWidth="520px"
      footer={footer}
    >
      <div className="d-flex flex-column gap-3">
        <div className="rounded-3 border bg-light px-3 py-2">
          <div className="small text-muted">Menu aktif</div>
          <div className="fw-semibold text-dark">{selectedMenu?.namaMenu || '-'}</div>
          <div className="small text-muted">{selectedMenu?.kategoriMenu || '-'}</div>
        </div>

        {errorMessage ? (
          <div className="alert alert-danger py-2 mb-0" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <FormInput
          label="Tanggal Stok"
          type="date"
          value={form.date}
          onChange={handleChange('date')}
          required
          wrapperClassName="mb-0"
        />

        <FormInput
          label="Jumlah Stok"
          type="number"
          min="0"
          step="1"
          value={form.estimate}
          onChange={handleChange('estimate')}
          placeholder="Contoh: 24"
          required
          wrapperClassName="mb-0"
          helperText="Satu menu hanya boleh memiliki satu data stok untuk satu tanggal."
        />
      </div>
    </Modal>
  )
}

export default StokMenuFormModal
