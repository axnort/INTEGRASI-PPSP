import Modal from '../../../../components/ui/Modal.jsx'
import PenilaianStatusBadge from './PenilaianStatusBadge.jsx'

function DetailRow({ label, value }) {
  return (
    <div className="col-md-6">
      <div className="small text-muted mb-1">{label}</div>
      <div className="fw-medium text-dark">{value || '-'}</div>
    </div>
  )
}

function formatNumber(value) {
  const amount = Number(value ?? 0)

  if (!Number.isFinite(amount)) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function PenilaianDetailModal({
  isOpen,
  row,
  canVerify = false,
  isVerifying = false,
  onClose,
  onVerify,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Penilaian Siswa"
      subtitle="Ringkasan nilai akhir, validator, dan elemen penilaian Coffee Shop."
      size="lg"
      maxWidth="980px"
      scrollBody
      contentMaxHeight="calc(100vh - 3rem)"
      footer={(
        <div className="w-100 d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={isVerifying}
          >
            Tutup
          </button>
          {canVerify ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onVerify}
              disabled={isVerifying}
            >
              {isVerifying ? 'Menyimpan...' : 'Verifikasi'}
            </button>
          ) : null}
        </div>
      )}
    >
      <div style={{ maxHeight: 'calc(100vh - 12rem)', overflowY: 'auto', paddingRight: '4px', overflowX: 'hidden' }}>
        {!row ? null : (
          <div className="d-flex flex-column gap-4">
            <div className="row g-3">
              <div className="col-12">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 rounded-3 border bg-light px-3 py-3">
                  <div>
                    <div className="small text-muted mb-1">Siswa</div>
                    <div className="fw-semibold text-dark">{row.namaSiswa}</div>
                    <div className="small text-muted">{row.kelas || '-'}</div>
                  </div>
                  <div className="text-md-end">
                    <div className="small text-muted mb-1">Status</div>
                    <PenilaianStatusBadge isVerified={row.isVerified} />
                  </div>
                </div>
              </div>

              <DetailRow label="Role Coffee Shop" value={row.role} />
              <DetailRow label="Tanggal Jadwal" value={row.tanggalLabel} />
              <DetailRow label="Nilai Akhir" value={formatNumber(row.nilaiAkhir)} />
              <DetailRow
                label="Validator Koordinator"
                value={row.validatorNama || (row.isVerified ? 'Terverifikasi' : '-')}
              />
              <div className="col-12">
                <div className="small text-muted mb-1">Catatan Penilaian</div>
                <div className="rounded-3 border bg-white px-3 py-3 text-dark">
                  {row.catatan || '-'}
                </div>
              </div>
            </div>

            <div className="rounded-3 border bg-white overflow-hidden">
              <div className="d-flex align-items-center justify-content-between gap-3 border-bottom bg-light px-3 py-3">
                <div>
                  <div className="fw-semibold text-dark">Detail Penilaian</div>
                  <div className="small text-muted">
                    {row.detailPenilaian.length} elemen kompetensi
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th className="text-nowrap">Kategori</th>
                      <th className="text-nowrap">Elemen Kompetensi</th>
                      <th className="text-center text-nowrap">Nilai</th>
                      <th className="text-nowrap">Capaian</th>
                      <th className="text-nowrap">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {row.detailPenilaian.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-4 text-muted">
                          Belum ada detail penilaian.
                        </td>
                      </tr>
                    ) : row.detailPenilaian.map((detail) => (
                      <tr key={detail.id}>
                        <td>{detail.kategori || '-'}</td>
                        <td>{detail.elemenKompetensi || '-'}</td>
                        <td className="text-center fw-semibold">{formatNumber(detail.nilai)}</td>
                        <td>{detail.capaian || '-'}</td>
                        <td>{detail.keterangan || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default PenilaianDetailModal
