import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { getPresensiListRequest } from '../../../api/coffeeshop/presensi-api.js'
import { getJadwalCoffeeshopReferenceDataRequest } from '../../../api/coffeeshop/penjadwalan-api.js'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import PresensiStatusBadge from './components/PresensiStatusBadge.jsx'
import PilihSiswaModal from '../penjadwalan/components/PilihSiswaModal.jsx'

const todayKey = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const parseDateValue = (value) => {
  if (!value) return null
  const [year, month, day] = String(value).split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

const formatDisplayDate = (value) => {
  const resolvedValue = String(value ?? '').trim()
  if (!resolvedValue) return '-'
  const resolvedDate = parseDateValue(resolvedValue) ?? new Date(`${resolvedValue}T00:00:00`)
  if (Number.isNaN(resolvedDate.getTime())) return resolvedValue
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(resolvedDate)
}

const normalizeStatus = (value) => {
  const status = String(value ?? '').trim().toUpperCase()
  return status || 'BELUM HADIR'
}

const normalizePresensiRow = (item, index = 0) => {
  const jadwalId = Number(item?.id_jadwal_coffeeshop ?? item?.ID_JADWAL_COFFEESHOP ?? 0)
  const siswa = item?.siswa ?? null
  const role = item?.role_coffeeshop ?? item?.roleCoffeeshop ?? null
  const rawSiswaId = item?.id_siswa_tetap ?? siswa?.id_siswa_tetap ?? item?.ID_SISWA_TETAP ?? ''
  const siswaId = rawSiswaId === null || rawSiswaId === undefined || rawSiswaId === '' ? '' : Number(rawSiswaId)
  const tanggal = String(item?.tanggal_jadwal_coffeeshop ?? item?.TANGGAL_JADWAL_COFFEESHOP ?? '').slice(0, 10)
  const roleName = String(item?.nama_role_coffeeshop ?? role?.nama_role_coffeeshop ?? item?.NAMA_ROLE_COFFEESHOP ?? '').trim()
  const studentName = String(item?.nama_siswa_tetap ?? siswa?.nama_siswa_tetap ?? item?.NAMA_SISWA_TETAP ?? '').trim()
  const className = String(item?.nama_kelas_lengkap ?? siswa?.nama_kelas_lengkap ?? siswa?.kelas?.nama_kelas_lengkap ?? '').trim()
  const classId = String(item?.id_kelas ?? siswa?.id_kelas ?? siswa?.kelas?.id_kelas ?? '').trim()

  return {
    id: jadwalId || `presensi-${index}`,
    id_jadwal_coffeeshop: jadwalId,
    id_siswa_tetap: siswaId,
    tanggal_jadwal_coffeeshop: tanggal,
    tanggal_label: formatDisplayDate(tanggal),
    nama_siswa_tetap: studentName || 'Petugas',
    nama_role_coffeeshop: roleName || '-',
    nama_kelas_lengkap: className,
    id_kelas: classId,
    status_presensi: normalizeStatus(item?.status_presensi ?? item?.STATUS_PRESENSI),
    nip_validator_presensi: String(item?.nip_validator_presensi ?? item?.NIP_VALIDATOR_PRESENSI ?? '').trim(),
    nama_validator: String(item?.nama_validator ?? item?.NAMA_VALIDATOR ?? '').trim(),
  }
}

const unwrapData = (payload) => {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }
  return payload
}

const extractRows = (payload) => {
  if (Array.isArray(payload)) return payload
  if (!payload || typeof payload !== 'object') return []
  if (Array.isArray(payload.data)) return payload.data
  if (Array.isArray(payload.items)) return payload.items
  if ('data' in payload) return extractRows(payload.data)
  return []
}

function DaftarPresensi() {
  const todayDate = todayKey()
  const [selectedDate, setSelectedDate] = useState(todayDate)
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('semua')

  const [studentsList, setStudentsList] = useState([])
  const [isLoadingStudents, setIsLoadingStudents] = useState(false)
  const [studentsError, setStudentsError] = useState('')
  const [isPilihSiswaOpen, setIsPilihSiswaOpen] = useState(false)

  const selectedDateLabel = selectedStudentId !== 'semua'
    ? 'Semua Tanggal'
    : formatDisplayDate(selectedDate)

  const scheduleRows = useMemo(() => {
    const studentRows = rows.filter((row) => Number(row?.id_siswa_tetap) > 0)
    if (selectedStudentId === 'semua') return studentRows
    return studentRows.filter((row) => String(row?.id_siswa_tetap) === selectedStudentId)
  }, [rows, selectedStudentId])

  useEffect(() => {
    let isMounted = true
    const loadReferences = async () => {
      setIsLoadingStudents(true)
      try {
        const res = await getJadwalCoffeeshopReferenceDataRequest()
        const data = unwrapData(res) ?? {}
        const rawSiswa = Array.isArray(data?.siswa) ? data.siswa : []
        const normalizedSiswa = rawSiswa.map((item) => {
          const className = String(
            item?.nama_kelas_lengkap
              || item?.kelas?.nama_kelas_lengkap
              || item?.kode_kelas
              || '',
          ).trim()

          return {
            id: item?.id_siswa_tetap ?? '',
            sourceId: item?.id_siswa_tetap ?? '',
            name: item?.nama_siswa_tetap ?? '-',
            major: item?.jurusan_siswa_tetap || item?.kelas?.jurusan_label || '',
            subtitle: item?.nisn_siswa || '',
            classId: item?.id_kelas ? String(item.id_kelas) : className,
            className,
            nisn: item?.nisn_siswa || '',
          }
        })
        if (isMounted) {
          setStudentsList(normalizedSiswa)
        }
      } catch (err) {
        console.error('Failed to load student references:', err)
        if (isMounted) {
          setStudentsError('Gagal memuat daftar siswa.')
        }
      } finally {
        if (isMounted) {
          setIsLoadingStudents(false)
        }
      }
    }
    void loadReferences()
    return () => {
      isMounted = false
    }
  }, [])

  const loadPageData = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const params = {}
      if (selectedStudentId !== 'semua') {
        params.id_siswa_tetap = selectedStudentId
      } else {
        params.tanggal = selectedDate
      }

      const payload = await getPresensiListRequest(params)
      const normalizedRows = extractRows(unwrapData(payload))
        .map(normalizePresensiRow)

      setRows(normalizedRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat daftar presensi.')
    } finally {
      setIsLoading(false)
    }
  }, [selectedDate, selectedStudentId])

  useEffect(() => {
    void loadPageData()
  }, [loadPageData])

  const handleResetFilters = () => {
    setSelectedDate(todayDate)
    setSelectedStudentId('semua')
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-3 p-lg-4">
      <Card className="border-0 shadow-sm">
        <CardBody className="p-3 p-lg-4 d-flex flex-column gap-4">
          <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
            <div>
              <h3 className="h5 mb-1">Daftar Presensi Petugas</h3>
              <p className="text-muted mb-0">
                Pantau status kehadiran siswa, waiter, dan petugas operasional Coffee Shop.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <span className="badge text-bg-light border text-secondary px-3 py-2 rounded-pill">
                {selectedDateLabel}
              </span>
              <span className="badge text-bg-light border text-secondary px-3 py-2 rounded-pill">
                {scheduleRows.length} petugas tampil
              </span>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-end gap-2">
            <div>
              <label className="form-label small text-muted mb-1">Tanggal</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={selectedDate}
                onChange={(event) => {
                  setSelectedDate(event.target.value || todayDate)
                }}
                disabled={selectedStudentId !== 'semua'}
              />
            </div>
            <div>
              <label className="form-label small text-muted mb-1">Siswa</label>
              <div className="d-flex align-items-center gap-1">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                  onClick={() => setIsPilihSiswaOpen(true)}
                  style={{ minHeight: '31px' }}
                >
                  <i className="bi bi-person-fill"></i>
                  {selectedStudentId === 'semua'
                    ? 'Semua Siswa'
                    : studentsList.find((s) => String(s.id) === selectedStudentId)?.name || 'Pilih Siswa'}
                </button>
                {selectedStudentId !== 'semua' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-danger p-0 ms-1"
                    onClick={() => setSelectedStudentId('semua')}
                    title="Clear filter siswa"
                  >
                    <i className="bi bi-x-circle-fill" style={{ fontSize: '1.1rem' }}></i>
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={handleResetFilters}
              disabled={selectedDate === todayDate && selectedStudentId === 'semua'}
            >
              Reset Filter
            </button>
          </div>

          <div
            className="flex-grow-1 overflow-auto pe-1"
            style={{ maxHeight: 'calc(100vh - 20rem)', minHeight: '24rem' }}
          >
            {isLoading ? (
              <div className="rounded-3 border bg-light-subtle p-5 text-center text-muted">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                Memuat daftar presensi...
              </div>
            ) : pageError ? (
              <div className="alert alert-danger mb-0 rounded-3">
                <div className="fw-semibold mb-1">Gagal memuat presensi</div>
                <div>{pageError}</div>
              </div>
            ) : scheduleRows.length === 0 ? (
              <div className="rounded-3 border border-dashed bg-light-subtle p-5 text-center">
                <div className="fw-semibold fs-5 mb-2">Belum ada petugas terjadwal</div>
                <div className="text-muted">
                  Jadwal petugas untuk tanggal yang dipilih belum ditemukan di sistem.
                </div>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {scheduleRows.map((row) => {
                  const normalizedStatus = normalizeStatus(row?.status_presensi)
                  const validatorLabel = row?.nama_validator || row?.nip_validator_presensi || '-'

                  return (
                    <div
                      key={row?.id}
                      className="border rounded-3 p-3 bg-white"
                    >
                      <div className="d-flex flex-column gap-2">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <h4 className="mb-0 fw-semibold" style={{ fontSize: '1.02rem', color: '#111827' }}>
                            {row?.nama_siswa_tetap}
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
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      <PilihSiswaModal
        isOpen={isPilihSiswaOpen}
        onClose={() => setIsPilihSiswaOpen(false)}
        onSelect={(student) => {
          setSelectedStudentId(String(student.id))
          setIsPilihSiswaOpen(false)
        }}
        positionType="siswa"
        staffList={studentsList}
        isLoading={isLoadingStudents}
        errorMessage={studentsError}
        title="Pilih Siswa"
        subtitle="Pilih siswa untuk melihat riwayat dan status presensi mereka."
      />
    </div>
  )
}

export default DaftarPresensi
