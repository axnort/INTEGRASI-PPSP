import { useMemo, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

// Dropdown options for unit, mirroring BahanBakuFormModal
const SATUAN_OPTIONS = [
  { value: 'kg',   label: 'Kilogram (kg)' },
  { value: 'gram', label: 'Gram' },
  { value: 'ons',  label: 'Ons' },
  { value: 'liter',label: 'Liter' },
  { value: 'ml',   label: 'Mililiter (ml)' },
  { value: 'buah', label: 'Buah' },
  { value: 'pcs',  label: 'Pieces (pcs)' },
];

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
    bahanBakuId: '',
    jumlahPembelian: '',
    satuanPembelianBahanBaku: '',
    hargaPembelianBahan: '',
  }
}

function getFormState(initialData) {
  const details = Array.isArray(initialData?.detailPembelian)
    ? initialData.detailPembelian.map((detail) => ({
      id: detail?.detailId ?? detail?.id ?? '',
      bahanBakuId: String(detail?.bahanBakuId ?? ''),
      jumlahPembelian: String(detail?.jumlahPembelian ?? ''),
      satuanPembelianBahanBaku: detail?.satuanPembelianBahanBaku ?? '',
      hargaPembelianBahan: String(detail?.hargaPembelianBahan ?? ''),
    }))
    : []

  return {
    tanggalPembelian: initialData?.tanggalPembelian ?? getTodayDateValue(),
    linkNotaPembelian: initialData?.linkNotaPembelian ?? '',
    detailPembelian: details.length > 0 ? details : [createEmptyDetail()],
  }
}

function PembelianBahanFormModal({
  isOpen,
  title,
  submitLabel,
  initialData,
  ingredientOptions = [],
  errorMessage = '',
  isLoadingIngredients = false,
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => getFormState(initialData))

  const detailTotal = useMemo(
    () => formData.detailPembelian.reduce((total, detail) => {
      const jumlahPembelian = toNumber(detail.jumlahPembelian)
      const hargaPembelianBahan = toNumber(detail.hargaPembelianBahan)

      if (!Number.isFinite(jumlahPembelian) || !Number.isFinite(hargaPembelianBahan)) {
        return total
      }

      return total + (jumlahPembelian * hargaPembelianBahan)
    }, 0),
    [formData.detailPembelian],
  )

  const ingredientOptionMap = useMemo(
    () => new Map(ingredientOptions.map((option) => [String(option.value), option])),
    [ingredientOptions],
  )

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
      detailPembelian: current.detailPembelian.map((detail, detailIndex) => {
        if (detailIndex !== index) {
          return detail
        }

        if (key === 'bahanBakuId') {
          const selectedIngredient = ingredientOptionMap.get(String(value))

          return {
            ...detail,
            bahanBakuId: value,
            satuanPembelianBahanBaku: selectedIngredient?.satuanBahanBaku || detail.satuanPembelianBahanBaku,
          }
        }

        return { ...detail, [key]: value }
      }),
    }))
  }

  const handleAddDetail = () => {
    setFormData((current) => ({
      ...current,
      detailPembelian: [...current.detailPembelian, createEmptyDetail()],
    }))
  }

  const handleRemoveDetail = (index) => {
    setFormData((current) => ({
      ...current,
      detailPembelian: current.detailPembelian.filter((_, detailIndex) => detailIndex !== index),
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
      subtitle="Lengkapi transaksi pembelian bahan baku Coffee Shop."
      size="lg"
      maxWidth="900px"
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
            form="pembelian-bahan-form"
            className="btn btn-primary"
            disabled={isSubmitting || isLoadingIngredients}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="pembelian-bahan-form" onSubmit={handleSubmit}>
        {errorMessage ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <FormInput
              label="Tanggal Pembelian"
              name="tanggalPembelian"
              type="date"
              value={formData.tanggalPembelian}
              onChange={handleHeaderChange}
              required
              disabled={isSubmitting}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12 col-md-6">
            <FormInput
              label="Total Pembelian"
              name="totalPembelian"
              value={String(detailTotal)}
              readOnly
              prefix="Rp"
              helperText={`Total otomatis dari detail: ${formatCurrency(detailTotal)}`}
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12">
            <FormInput
              label="Link Nota"
              name="linkNotaPembelian"
              type="url"
              value={formData.linkNotaPembelian}
              onChange={handleHeaderChange}
              placeholder="https://contoh.com/nota-pembelian.jpg"
              disabled={isSubmitting}
              helperText="Opsional. Isi jika ada tautan nota pembelian."
              wrapperClassName="mb-0"
            />
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center mt-4 mb-3">
          <div>
            <h6 className="mb-1">Detail Pembelian</h6>
            <div className="small text-muted">
              Tambahkan minimal satu bahan agar total pembelian bisa dihitung otomatis.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={handleAddDetail}
            disabled={isSubmitting || isLoadingIngredients}
          >
            <i className="bi bi-plus-lg me-1"></i>
            Tambah Detail
          </button>
        </div>

        {isLoadingIngredients ? (
          <div className="rounded border bg-light-subtle px-3 py-3 text-muted">
            Memuat daftar bahan baku...
          </div>
        ) : formData.detailPembelian.length === 0 ? (
          <div className="rounded border bg-light-subtle px-3 py-3 text-muted">
            Belum ada detail pembelian. Tambahkan minimal satu bahan baku.
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {formData.detailPembelian.map((detail, index) => {
              const selectedIngredient = ingredientOptionMap.get(String(detail.bahanBakuId))
              const subtotal = toNumber(detail.jumlahPembelian) * toNumber(detail.hargaPembelianBahan)

              return (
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
                    <div className="col-12 col-md-6">
                      <FormSelect
                        label="Bahan Baku"
                        name={`detail-bahan-${index}`}
                        value={detail.bahanBakuId}
                        onChange={(event) => handleDetailChange(index, 'bahanBakuId', event.target.value)}
                        options={ingredientOptions}
                        required
                        disabled={isSubmitting}
                        wrapperClassName="mb-0"
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <FormInput
                        label="Jumlah"
                        name={`detail-jumlah-${index}`}
                        value={detail.jumlahPembelian}
                        onChange={(event) => handleDetailChange(index, 'jumlahPembelian', event.target.value)}
                        inputMode="decimal"
                        min={0}
                        required
                        disabled={isSubmitting}
                        wrapperClassName="mb-0"
                      />
                    </div>
                    <div className="col-12 col-md-3">
                       <FormSelect
                         label="Satuan"
                         name={`detail-satuan-${index}`}
                         value={detail.satuanPembelianBahanBaku}
                         onChange={e => handleDetailChange(index, 'satuanPembelianBahanBaku', e.target.value)}
                         options={SATUAN_OPTIONS}
                         placeholder="Pilih satuan"
                         required
                         disabled={isSubmitting}
                         wrapperClassName="mb-0"
                       />
                     </div>
                    <div className="col-12 col-md-6">
                      <FormInput
                        label="Harga per Satuan"
                        name={`detail-harga-${index}`}
                        value={detail.hargaPembelianBahan}
                        onChange={(event) => handleDetailChange(index, 'hargaPembelianBahan', event.target.value)}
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
                        label="Subtotal"
                        name={`detail-subtotal-${index}`}
                        value={Number.isFinite(subtotal) ? formatCurrency(subtotal) : 'Rp0'}
                        readOnly
                        helperText="Subtotal dihitung otomatis dari jumlah x harga."
                        wrapperClassName="mb-0"
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </form>
    </Modal>
  )
}

export default PembelianBahanFormModal
