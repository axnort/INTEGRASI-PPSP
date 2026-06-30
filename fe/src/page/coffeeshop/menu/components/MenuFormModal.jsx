import { useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

function getFormState(initialData) {
  return {
    namaMenu: initialData?.namaMenu ?? '',
    kategoriMenu: initialData?.kategoriMenu ?? '',
    hargaJualMenu: String(initialData?.hargaJualMenu ?? ''),
    linkFotoMenu: initialData?.linkFotoMenu ?? '',
  }
}

function MenuFormModal({
  isOpen,
  title,
  submitLabel,
  initialData,
  categories = [],
  errorMessage = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => getFormState(initialData))
  const categoryOptions = [
    { value: 'Makanan', label: 'Makanan' },
    { value: 'Minuman', label: 'Minuman' },
  ]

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
      subtitle="Lengkapi data menu operasional Coffee Shop."
      size="md"
      maxWidth="620px"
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
            form="menu-coffeeshop-form"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="menu-coffeeshop-form" onSubmit={handleSubmit}>
        {errorMessage ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <div className="row g-3">
          <div className="col-12">
            <FormInput
              label="Nama Menu"
              name="namaMenu"
              value={formData.namaMenu}
              onChange={handleChange}
              placeholder="Masukkan nama menu"
              required
              disabled={isSubmitting}
              maxLength={255}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12">
            <FormSelect
              label="Kategori Menu"
              name="kategoriMenu"
              value={formData.kategoriMenu}
              onChange={handleChange}
              placeholder="-- Pilih Kategori --"
              required
              disabled={isSubmitting}
              options={categoryOptions}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12">
            <FormInput
              label="Harga Jual"
              name="hargaJualMenu"
              value={formData.hargaJualMenu}
              onChange={handleChange}
              placeholder="Contoh: 18000"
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
              label="Link Foto Menu"
              name="linkFotoMenu"
              type="url"
              value={formData.linkFotoMenu}
              onChange={handleChange}
              placeholder="https://example.com/foto-menu.jpg"
              required
              disabled={isSubmitting}
              helperText="Masukkan URL gambar langsung, misalnya .jpg, .jpeg, .png, atau .webp."
              wrapperClassName="mb-0"
            />
          </div>
          {formData.linkFotoMenu ? (
            <div className="col-12">
              <div className="rounded border bg-light-subtle p-3">
                <div className="small text-muted mb-2">Preview Foto</div>
                <img
                  src={formData.linkFotoMenu}
                  alt={formData.namaMenu || 'Preview foto menu'}
                  className="rounded border object-fit-cover"
                  style={{ width: '100%', maxWidth: '220px', height: '160px' }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </form>
    </Modal>
  )
}

export default MenuFormModal
