import PresensiStatusBadge from './PresensiStatusBadge.jsx'

const STATUS_OPTIONS = ['HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'TIDAK HADIR']

const normalizeStatus = (value) => {
  const status = String(value ?? '').trim().toUpperCase()
  return status || 'BELUM HADIR'
}

const getActionButtonAppearance = (status) => {
  if (status === 'HADIR') {
    return {
      color: '#328056',
      background: '#edf8ef',
      borderColor: '#cfe7d6',
    }
  }

  if (status === 'TERLAMBAT') {
    return {
      color: '#b2771c',
      background: '#fff6e8',
      borderColor: '#f3dbb3',
    }
  }

  if (status === 'IZIN') {
    return {
      color: '#6b5ccb',
      background: '#f2efff',
      borderColor: '#ddd5ff',
    }
  }

  if (status === 'SAKIT') {
    return {
      color: '#3c87a6',
      background: '#edf8fd',
      borderColor: '#d0eaf6',
    }
  }

  return {
    color: '#d65a67',
    background: '#fff3f4',
    borderColor: '#f3c7cd',
  }
}

function PresensiAttendanceList({
  rows = [],
  dailyRows = [],
  isLoading = false,
  pageError = '',
  pendingVerifications = {},
  onVerify,
}) {
  if (isLoading) {
    return (
      <div className="rounded-3 border bg-light-subtle p-5 text-center text-muted">
        <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
        Memuat daftar presensi...
      </div>
    )
  }

  if (pageError) {
    return (
      <div className="alert alert-danger mb-0 rounded-3">
        <div className="fw-semibold mb-1">Gagal memuat presensi</div>
        <div>{pageError}</div>
      </div>
    )
  }

  if (rows.length === 0) {
    const hasDailyRows = Array.isArray(dailyRows) && dailyRows.length > 0
    const title = hasDailyRows ? 'Belum ada presensi petugas' : 'Belum ada petugas terjadwal'
    const description = hasDailyRows
      ? 'Data presensi petugas pada tanggal yang dipilih belum tersedia.'
      : 'Jadwal petugas untuk tanggal yang dipilih belum ditemukan di sistem.'

    return (
      <div className="rounded-3 border border-dashed bg-light-subtle p-5 text-center">
        <div className="fw-semibold fs-5 mb-2">{title}</div>
        <div className="text-muted">{description}</div>
      </div>
    )
  }

  return (
    <div className="d-flex flex-column gap-2">
      {rows.map((row) => {
        const normalizedStatus = normalizeStatus(row?.status_presensi)
        const pendingStatus = pendingVerifications[row?.id_jadwal_coffeeshop]
        const isUpdating = Boolean(pendingStatus)
        const validatorLabel = row?.nama_validator || row?.nip_validator_presensi || '-'
        const studentLabel = row?.nama_siswa_tetap && row?.nama_siswa_tetap !== 'Petugas'
          ? row.nama_siswa_tetap
          : ''

        return (
          <div
            key={row?.id ?? row?.id_jadwal_coffeeshop}
            className="border rounded-3 p-3 bg-white"
          >
            <div className="d-flex flex-column gap-2">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h4 className="mb-0 fw-semibold" style={{ fontSize: '1.02rem', color: '#111827' }}>
                  {studentLabel || 'Petugas'}
                </h4>
                <PresensiStatusBadge status={normalizedStatus} />
              </div>

              <div className="d-flex flex-wrap gap-2">
                <span
                  className="badge rounded-pill border px-3 py-2 fw-semibold"
                  style={{ backgroundColor: '#f8fafc', borderColor: '#d8e2ef', color: '#6b7280', fontSize: '0.82rem' }}
                >
                  Role: {row?.nama_role_coffeeshop || '-'}
                </span>
                <span
                  className="badge rounded-pill border px-3 py-2 fw-semibold"
                  style={{ backgroundColor: '#f8fafc', borderColor: '#d8e2ef', color: '#6b7280', fontSize: '0.82rem' }}
                >
                  Jadwal #{row?.id_jadwal_coffeeshop}
                </span>
                <span
                  className="badge rounded-pill border px-3 py-2 fw-semibold"
                  style={{ backgroundColor: '#f8fafc', borderColor: '#d8e2ef', color: '#6b7280', fontSize: '0.82rem' }}
                >
                  {row?.tanggal_label || '-'}
                </span>
              </div>

              {validatorLabel !== '-' ? (
                <div className="small" style={{ color: '#6b7280' }}>
                  Validator: {validatorLabel}
                </div>
              ) : null}

              <div className="border-top" style={{ borderColor: '#e5edf6' }}></div>

              <div className="d-flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((statusOption) => {
                  const tone = getActionButtonAppearance(statusOption)

                  return (
                    <button
                      key={statusOption}
                      type="button"
                      className="btn rounded-2 px-3 py-1 fw-semibold"
                      style={{
                        color: tone.color,
                        backgroundColor: '#ffffff',
                        borderColor: tone.borderColor,
                        fontSize: '0.88rem',
                        minWidth: '8.5rem',
                      }}
                      disabled={isUpdating || normalizedStatus === statusOption}
                      onClick={() => onVerify?.(row, statusOption)}
                    >
                      {pendingStatus === statusOption ? 'Menyimpan...' : `Tandai ${statusOption}`}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default PresensiAttendanceList
