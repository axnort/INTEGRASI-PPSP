import Modal from '../../../../components/ui/Modal.jsx'

function formatCurrency(value) {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function formatDateDisplay(value) {
  const rawValue = String(value ?? '').trim()

  if (!rawValue) {
    return '-'
  }

  const parsedDate = new Date(rawValue)

  if (Number.isNaN(parsedDate.getTime())) {
    return rawValue
  }

  return parsedDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function PembelianBahanDetailModal({
  isOpen,
  data,
  isLoading = false,
  onClose,
}) {
  const fields = [
    { label: 'Tanggal Pembelian', value: formatDateDisplay(data?.tanggalPembelian) },
    { label: 'Total Pembelian', value: formatCurrency(data?.totalPembelian) },
    { label: 'Jumlah Item', value: data?.detailPembelianCount ?? 0 },
    { label: 'Link Nota', value: data?.linkNotaPembelian || '-' },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Pembelian Bahan"
      subtitle="Ringkasan transaksi pembelian bahan baku Coffee Shop."
      size="lg"
      maxWidth="760px"
      footer={(
        <div className="w-100 d-flex justify-content-end">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      )}
    >
      {isLoading ? (
        <div className="py-4 text-center text-muted">Memuat detail pembelian...</div>
      ) : (
        <div className="w-100 px-1">
          <div
            className="row g-3"
            style={{
              gap: 0,
              marginLeft: '-0.375rem',
              marginRight: '-0.375rem',
            }}
          >
            {fields.map((field) => (
              <div key={field.label} className="col-12 col-md-6" style={{ paddingInline: '0.375rem' }}>
                <div className="rounded border bg-light-subtle px-3 py-3 h-100">
                  <div className="small text-muted mb-1">{field.label}</div>
                  <div className="fw-semibold text-dark text-break">{field.value}</div>
                </div>
              </div>
            ))}
            <div className="col-12" style={{ paddingInline: '0.375rem' }}>
              <div className="rounded border bg-light-subtle px-3 py-3">
                <div className="small text-muted mb-3">Detail Bahan Dibeli</div>
                {Array.isArray(data?.detailPembelian) && data.detailPembelian.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Nama Bahan</th>
                          <th className="text-center">Jumlah</th>
                          <th className="text-center">Satuan</th>
                          <th className="text-end">Harga</th>
                          <th className="text-end">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.detailPembelian.map((detail, index) => (
                          <tr key={detail.id ?? index}>
                            <td>{index + 1}</td>
                            <td>{detail.namaBahan}</td>
                            <td className="text-center">{detail.jumlahPembelian}</td>
                            <td className="text-center">{detail.satuanPembelianBahanBaku}</td>
                            <td className="text-end">{formatCurrency(detail.hargaPembelianBahan)}</td>
                            <td className="text-end">{formatCurrency(detail.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-muted">Belum ada detail bahan pada transaksi ini.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default PembelianBahanDetailModal
