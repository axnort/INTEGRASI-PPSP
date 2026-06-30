import Modal from '../../../../components/ui/Modal.jsx'

function formatDecimal(value) {
  const numberValue = Number(value ?? 0)

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(numberValue) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(numberValue) ? numberValue : 0)
}

function formatCurrency(value) {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function BahanBakuDetailModal({
  isOpen,
  data,
  onClose,
}) {
  const fields = [
    { label: 'Nama Bahan', value: data?.namaBahan || '-' },
    { label: 'Kuantiti Stok', value: formatDecimal(data?.kuantitiStokBahan) },
    { label: 'Satuan', value: data?.satuanBahanBaku || '-' },
    { label: 'Harga Beli', value: formatCurrency(data?.hargaBeli) },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Bahan Baku"
      subtitle="Ringkasan data bahan baku Coffee Shop."
      size="md"
      maxWidth="560px"
      footer={(
        <div className="w-100 d-flex justify-content-end">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      )}
    >
      <div className="w-100 px-1">
        <div className="row g-3 mx-0" style={{ gap: 0 }}>
          {fields.map((field) => (
            <div key={field.label} className="col-12 px-0">
              <div className="rounded border bg-light-subtle px-3 py-3">
                <div className="small text-muted mb-1">{field.label}</div>
                <div className="fw-semibold text-dark">{field.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export default BahanBakuDetailModal
