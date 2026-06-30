import Modal from '../../../../components/ui/Modal.jsx'

function formatCurrency(value) {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function MenuDetailModal({
  isOpen,
  data,
  onClose,
}) {
  const fields = [
    { label: 'Nama Menu', value: data?.namaMenu || '-' },
    { label: 'Kategori', value: data?.kategoriMenu || '-' },
    { label: 'Harga Jual', value: formatCurrency(data?.hargaJualMenu) },
    { label: 'HPP', value: formatCurrency(data?.hargaPokokMenu) },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Menu Coffee Shop"
      subtitle="Ringkasan informasi menu operasional Coffee Shop."
      size="md"
      maxWidth="680px"
      footer={(
        <div className="w-100 d-flex justify-content-end">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      )}
    >
      <div className="row g-4">
        {/* Left Column: Photo Preview */}
        <div className="col-12 col-md-5">
          <div className="d-flex flex-column align-items-center justify-content-center h-100 rounded border bg-light-subtle p-3 text-center">
            {data?.linkFotoMenu ? (
              <img
                src={data.linkFotoMenu}
                alt={data?.namaMenu || 'Foto menu'}
                className="rounded border object-fit-cover shadow-sm w-100"
                style={{ height: '180px' }}
              />
            ) : (
              <div
                className="d-flex align-items-center justify-content-center rounded border bg-white text-muted fw-semibold w-100"
                style={{ height: '180px' }}
              >
                Foto tidak tersedia
              </div>
            )}
            <div className="small text-muted mt-2 fw-semibold text-uppercase">Foto Menu</div>
          </div>
        </div>

        {/* Right Column: Menu Information */}
        <div className="col-12 col-md-7 d-flex align-items-center">
          <table className="table table-borderless align-middle mb-0 w-100">
            <tbody>
              {fields.map((field) => (
                <tr key={field.label}>
                  <td className="text-muted py-2" style={{ width: '110px', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{field.label}</td>
                  <td className="py-2" style={{ width: '10px' }}>:</td>
                  <td className="fw-semibold text-dark py-2">{field.value}</td>
                </tr>
              ))}
              <tr>
                <td className="text-muted py-2 align-top" style={{ width: '110px', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>Link Foto</td>
                <td className="py-2 align-top">:</td>
                <td className="py-2 align-top">
                  {data?.linkFotoMenu ? (
                    <a
                      href={data.linkFotoMenu}
                      target="_blank"
                      rel="noreferrer"
                      className="text-decoration-none fw-semibold"
                    >
                      Buka Tautan ↗
                    </a>
                  ) : (
                    <span className="fw-semibold text-dark">-</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  )
}

export default MenuDetailModal
