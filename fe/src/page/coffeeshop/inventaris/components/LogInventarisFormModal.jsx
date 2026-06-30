import { useMemo, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'
import StatusBadge from '../../../../components/ui/StatusBadge.jsx'

const KONDISI_OPTIONS = [
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak', label: 'Rusak' },
  { value: 'Perlu Perbaikan', label: 'Perlu Perbaikan' },
]

function getTodayDateValue() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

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

function createBatchItem(item) {
  return {
    inventarisId: String(item?.inventarisId ?? ''),
    namaBarangCoffeeshop: item?.namaBarangCoffeeshop ?? '-',
    existingLogInventarisId: Number(item?.existingLogInventarisId ?? 0),
    initialKondisiBarangCoffeeshop: item?.initialKondisiBarangCoffeeshop ?? '',
    initialKetBarangCoffeeshop: item?.initialKetBarangCoffeeshop ?? '',
    kondisiBarangCoffeeshop: item?.kondisiBarangCoffeeshop ?? '',
    ketBarangCoffeeshop: item?.ketBarangCoffeeshop ?? '',
  }
}

function getCreateState(inventarisOptions = []) {
  return {
    tglCekBarangCoffeeshop: getTodayDateValue(),
    items: inventarisOptions.map(createBatchItem),
  }
}

function getEditState(initialData) {
  return {
    inventarisId: String(initialData?.inventarisId ?? ''),
    namaBarangCoffeeshop: initialData?.namaBarangCoffeeshop ?? '-',
    tglCekBarangCoffeeshop: normalizeInputDate(initialData?.tglCekBarangCoffeeshop),
    kondisiBarangCoffeeshop: initialData?.kondisiBarangCoffeeshop ?? '',
    ketBarangCoffeeshop:
      initialData?.ketBarangCoffeeshop && initialData.ketBarangCoffeeshop !== '-'
        ? initialData.ketBarangCoffeeshop
        : '',
  }
}

function getInitialFormState(mode, initialData, inventarisOptions) {
  if (mode === 'edit') {
    return getEditState(initialData)
  }

  if (Array.isArray(initialData?.items)) {
    return {
      tglCekBarangCoffeeshop:
        normalizeInputDate(initialData?.tglCekBarangCoffeeshop) || getTodayDateValue(),
      items: initialData.items.map(createBatchItem),
    }
  }

  return getCreateState(inventarisOptions)
}

function LogInventarisFormModal({
  isOpen,
  title,
  submitLabel,
  mode = 'create',
  inventarisOptions = [],
  initialData = null,
  errorMessage = '',
  isSubmitting = false,
  isHydrating = false,
  onDateChange,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() =>
    getInitialFormState(mode, initialData, inventarisOptions),
  )

  const formId = mode === 'edit' ? 'edit-log-inventaris-form' : 'create-log-inventaris-form'
  const isEditMode = mode === 'edit'

  const filledItemsCount = useMemo(
    () => (Array.isArray(formData.items)
      ? formData.items.filter((item) => String(item?.kondisiBarangCoffeeshop ?? '').trim()).length
      : 0),
    [formData.items],
  )

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))

    if (!isEditMode && name === 'tglCekBarangCoffeeshop') {
      onDateChange?.(value)
    }
  }

  const handleBatchItemChange = (index, key, value) => {
    setFormData((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (
        itemIndex === index
          ? { ...item, [key]: value }
          : item
      )),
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
      subtitle={isEditMode
        ? 'Perbarui log inventaris untuk barang yang dipilih.'
        : 'Isi log pengecekan yang sempat diisi saja. Inventaris lain bisa dilanjutkan petugas berikutnya.'}
      size={isEditMode ? 'md' : 'xl'}
      maxWidth={isEditMode ? '560px' : '1100px'}
      scrollBody={!isEditMode}
      contentMaxHeight="calc(100vh - 2.5rem)"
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
            form={formId}
            className="btn btn-primary"
            disabled={isSubmitting || isHydrating || (!isEditMode && inventarisOptions.length === 0)}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id={formId} onSubmit={handleSubmit}>
        <div style={!isEditMode ? { maxHeight: 'calc(100vh - 12rem)', overflowY: 'auto', paddingRight: '4px', overflowX: 'hidden' } : undefined}>
          {errorMessage ? (
            <div className="alert alert-danger py-2 mb-3" role="alert">
              {errorMessage}
            </div>
          ) : null}

          {isHydrating ? (
            <div className="alert alert-secondary py-2 mb-3" role="status">
              Memuat log inventaris yang sudah terisi untuk tanggal ini...
            </div>
          ) : null}

          {isEditMode ? (
            <div className="row g-3">
              <div className="col-12">
                <FormInput
                  label="Inventaris"
                  name="namaBarangCoffeeshop"
                  value={formData.namaBarangCoffeeshop}
                  readOnly
                  disabled={isSubmitting}
                  wrapperClassName="mb-0"
                />
              </div>
              <div className="col-12">
                <FormInput
                  label="Tanggal Cek"
                  type="date"
                  name="tglCekBarangCoffeeshop"
                  value={formData.tglCekBarangCoffeeshop}
                  required
                  disabled={true}
                  helperText="Tanggal log yang sudah disimpan tidak dapat diubah."
                  wrapperClassName="mb-0"
                />
              </div>
              <div className="col-12">
                <FormSelect
                  label="Kondisi"
                  name="kondisiBarangCoffeeshop"
                  value={formData.kondisiBarangCoffeeshop}
                  onChange={handleChange}
                  options={KONDISI_OPTIONS}
                  required
                  disabled={isSubmitting}
                  wrapperClassName="mb-0"
                />
              </div>
              <div className="col-12">
                <label className="form-label">Keterangan</label>
                <textarea
                  className="form-control"
                  name="ketBarangCoffeeshop"
                  rows={4}
                  value={formData.ketBarangCoffeeshop}
                  onChange={handleChange}
                  placeholder="Tambahkan catatan pemeriksaan untuk inventaris ini"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              <div className="rounded border bg-light-subtle px-3 py-3">
                <div className="row g-3 align-items-end">
                  <div className="col-12 col-lg-4">
                    <FormInput
                      label="Tanggal Cek"
                      type="date"
                      name="tglCekBarangCoffeeshop"
                      value={formData.tglCekBarangCoffeeshop}
                      required
                      disabled={true}
                      helperText="Mengikuti filter halaman utama. Ubah tanggal filter terlebih dahulu untuk membuat log kemarin."
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-lg-8">
                    <div className="rounded border bg-white px-3 py-2 h-100 d-flex flex-column justify-content-center">
                      <div className="small text-muted mb-1">Progress Pengisian</div>
                      <div className="fw-semibold text-dark">
                        {filledItemsCount} dari {inventarisOptions.length} inventaris sudah diisi kondisi.
                      </div>
                      <div className="small text-muted mt-1">
                        Item yang belum diisi akan dilewati saat disimpan.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {inventarisOptions.length === 0 ? (
                <div className="rounded border bg-light-subtle px-3 py-4 text-muted">
                  Belum ada inventaris aktif yang bisa dicatat lognya.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {formData.items.map((item, index) => (
                    <div key={`${item.inventarisId}-${index}`} className="w-100">
                      <div
                        className={`rounded border px-3 py-3 h-100 shadow-sm ${
                          item.existingLogInventarisId
                            ? 'bg-success-subtle border-success-subtle'
                            : 'bg-white'
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                          <div>
                            <div className="small text-muted">Inventaris</div>
                            <div className="fw-semibold text-dark">{item.namaBarangCoffeeshop}</div>
                            <div className="small text-muted mt-1">
                              {item.existingLogInventarisId
                                ? 'Sudah ada log untuk tanggal ini.'
                                : 'Belum ada log untuk tanggal ini.'}
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
                            <StatusBadge
                              active={!!item.existingLogInventarisId}
                              activeText="Sudah Terisi"
                              inactiveText="Belum Terisi"
                            />
                            <span className="badge rounded-pill text-bg-light border">
                              #{index + 1}
                            </span>
                          </div>
                        </div>

                        <div className="row g-3">
                          <div className="col-12 col-lg-4">
                            <FormSelect
                              label="Kondisi"
                              name={`kondisi-${item.inventarisId}`}
                              value={item.kondisiBarangCoffeeshop}
                              onChange={(event) => {
                                handleBatchItemChange(index, 'kondisiBarangCoffeeshop', event.target.value)
                              }}
                              options={KONDISI_OPTIONS}
                              disabled={isSubmitting || isHydrating}
                              wrapperClassName="mb-0"
                            />
                          </div>
                          <div className="col-12 col-lg-8">
                            <label className="form-label">Keterangan</label>
                            <textarea
                              className="form-control"
                              name={`keterangan-${item.inventarisId}`}
                              rows={3}
                              value={item.ketBarangCoffeeshop}
                              onChange={(event) => {
                                handleBatchItemChange(index, 'ketBarangCoffeeshop', event.target.value)
                              }}
                              placeholder="Contoh: stabil, perlu dibersihkan, atau ada kendala"
                              disabled={isSubmitting || isHydrating}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}

export default LogInventarisFormModal
