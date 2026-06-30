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

function PengeluaranDetailModal({
  isOpen,
  data,
  isLoading = false,
  onClose,
}) {
  const fields = [
    { label: 'Tanggal Pengeluaran', value: formatDateDisplay(data?.tanggalPengeluaran) },
    { label: 'Total Pengeluaran', value: formatCurrency(data?.totalPengeluaran) },
    { label: 'Jumlah Item', value: data?.detailPengeluaranCount ?? 0 },
    { label: 'Keterangan', value: data?.ketPengeluaran || '-' },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Pengeluaran Non Bahan Baku"
      subtitle="Ringkasan transaksi pengeluaran Coffee Shop di luar pembelian bahan baku."
      size="lg"
      maxWidth="840px"
      footer={(
        <div className="w-100 d-flex justify-content-end">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      )}
    >
      {isLoading ? (
        <div className="py-4 text-center text-muted">Memuat detail pengeluaran...</div>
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
                <div className="small text-muted mb-3">Detail Pengeluaran</div>
                {Array.isArray(data?.detailPengeluaran) && data.detailPengeluaran.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Deskripsi</th>
                          <th>Link Nota</th>
                          <th className="text-end">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.detailPengeluaran.map((detail, index) => (
                          <tr key={detail.id ?? index}>
                            <td>{index + 1}</td>
                            <td>{detail.deskripsiPengeluaran || '-'}</td>
                            <td>
                              {detail.linkNotaPengeluaran ? (
                                <a
                                  href={detail.linkNotaPengeluaran}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary text-decoration-underline"
                                >
                                  Buka Nota
                                </a>
                              ) : (
                                <span className="text-muted">-</span>
                              )}
                            </td>
                            <td className="text-end">{formatCurrency(detail.subtotalPengeluaran)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-muted">Belum ada detail pengeluaran pada transaksi ini.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default PengeluaranDetailModal
