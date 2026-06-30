import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import {
  generatePresensiQrRequest,
  getActivePresensiQrRequest,
  getPresensiListRequest,
  verifyPresensiRequest,
} from '../../../api/coffeeshop/presensi-api.js'
import { getJadwalCoffeeshopReferenceDataRequest } from '../../../api/coffeeshop/penjadwalan-api.js'
import Button from '../../../components/ui/Button.jsx'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import PresensiAttendanceList from './components/PresensiAttendanceList.jsx'
import PilihSiswaModal from '../penjadwalan/components/PilihSiswaModal.jsx'

const todayKey = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const unwrapData = (payload) => {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

const extractRows = (payload) => {
  if (Array.isArray(payload)) {
    return payload
  }

  if (!payload || typeof payload !== 'object') {
    return []
  }

  if (Array.isArray(payload.data)) {
    return payload.data
  }

  if (Array.isArray(payload.items)) {
    return payload.items
  }

  if ('data' in payload) {
    return extractRows(payload.data)
  }

  return []
}

const parseDateValue = (value) => {
  if (!value) return null

  const [year, month, day] = String(value).split('-').map(Number)

  if (!year || !month || !day) {
    return null
  }

  return new Date(year, month - 1, day)
}

const formatDateValue = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const formatDisplayDate = (value) => {
  const resolvedValue = String(value ?? '').trim()

  if (!resolvedValue) {
    return '-'
  }

  const resolvedDate = parseDateValue(resolvedValue) ?? new Date(`${resolvedValue}T00:00:00`)

  if (Number.isNaN(resolvedDate.getTime())) {
    return resolvedValue
  }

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
  const siswaId = rawSiswaId === null || rawSiswaId === undefined || rawSiswaId === ''
    ? ''
    : Number(rawSiswaId)
  const tanggal = String(item?.tanggal_jadwal_coffeeshop ?? item?.TANGGAL_JADWAL_COFFEESHOP ?? '').slice(0, 10)
  const roleName = String(
    item?.nama_role_coffeeshop
    ?? role?.nama_role_coffeeshop
    ?? item?.NAMA_ROLE_COFFEESHOP
    ?? '',
  ).trim()
  const studentName = String(
    item?.nama_siswa_tetap
    ?? siswa?.nama_siswa_tetap
    ?? item?.NAMA_SISWA_TETAP
    ?? '',
  ).trim()
  const className = String(
    item?.nama_kelas_lengkap
    ?? siswa?.nama_kelas_lengkap
    ?? siswa?.kelas?.nama_kelas_lengkap
    ?? '',
  ).trim()
  const classId = String(
    item?.id_kelas
    ?? siswa?.id_kelas
    ?? siswa?.kelas?.id_kelas
    ?? '',
  ).trim()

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

const normalizeQrData = (response) => {
  const data = unwrapData(response) ?? response

  return {
    image: String(data?.qr_image ?? '').trim(),
    payload: String(data?.payload ?? '').trim(),
    tanggal: String(data?.tanggal ?? '').trim(),
    expiresAt: String(data?.expires_at ?? '').trim(),
  }
}

function PresensiGuru() {
  const alert = useAlert()
  const { actor, role } = useCoffeeshopAuth()
  const todayDate = todayKey()
  const [selectedDate, setSelectedDate] = useState(todayDate)
  const [rows, setRows] = useState([])
  const [dailyRows, setDailyRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [sharedQr, setSharedQr] = useState(null)
  const [qrError, setQrError] = useState('')
  const [isGeneratingQr, setIsGeneratingQr] = useState(false)
  const [isQrModalOpen, setIsQrModalOpen] = useState(false)
  const [pendingVerifications, setPendingVerifications] = useState({})
  const [selectedStudentId, setSelectedStudentId] = useState('semua')
  const [studentsList, setStudentsList] = useState([])
  const [isLoadingStudents, setIsLoadingStudents] = useState(false)
  const [studentsError, setStudentsError] = useState('')
  const [isPilihSiswaOpen, setIsPilihSiswaOpen] = useState(false)

  const validatorNip = String(actor?.nip_karyawan ?? actor?.id ?? '').trim()
  const validatorName = String(actor?.nama_karyawan ?? actor?.name ?? '').trim()
  const normalizedRole = String(role ?? '').trim().toLowerCase()
  const canOpenQr = ['guru_pendamping', 'guru_koordinator'].includes(normalizedRole)
  const isViewingToday = selectedDate === todayDate
  const selectedDateLabel = selectedStudentId !== 'semua'
    ? 'Semua Tanggal'
    : formatDisplayDate(selectedDate)

  useEffect(() => {
    let isMounted = true
    const loadStudents = async () => {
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
    void loadStudents()
    return () => {
      isMounted = false
    }
  }, [])

  const scheduleRows = useMemo(
    () => {
      const studentRows = rows.filter((row) => Number(row?.id_siswa_tetap) > 0)
      if (selectedStudentId === 'semua') return studentRows
      return studentRows.filter((row) => String(row?.id_siswa_tetap) === selectedStudentId)
    },
    [rows, selectedStudentId],
  )

  const studentFilterOptions = useMemo(() => {
    const uniqueStudents = new Map()
    rows.forEach((row) => {
      const id = String(row?.id_siswa_tetap ?? '')
      const name = String(row?.nama_siswa_tetap ?? '').trim()
      if (id && id !== '' && Number(id) > 0 && !uniqueStudents.has(id)) {
        uniqueStudents.set(id, name || 'Petugas')
      }
    })
    const options = [...uniqueStudents.entries()].map(([value, label]) => ({ value, label }))
    return [{ value: 'semua', label: 'Semua Siswa' }, ...options]
  }, [rows])
  const dailyScheduleRows = useMemo(
    () => dailyRows.filter((row) => Number(row?.id_siswa_tetap) > 0),
    [dailyRows],
  )

  const applyQrResponse = (response) => {
    const nextQr = normalizeQrData(response)
    setSharedQr(nextQr)
    setQrError('')
    return nextQr
  }

  const handleOpenQr = async () => {
    if (sharedQr?.image) {
      setIsQrModalOpen(true)
      return
    }

    const nextQr = await handleActivateQr()

    if (nextQr?.image) {
      setIsQrModalOpen(true)
    }
  }

  const handleActivateQr = useCallback(async ({
    showToast = true,
    tanggal = selectedDate,
  } = {}) => {
    if (tanggal !== todayDate) {
      setSharedQr(null)
      setQrError('QR hanya tersedia untuk tanggal hari ini. Pilih tanggal hari ini untuk melihat atau mengaktifkan QR aktif.')

        if (showToast) {
          alert.info('QR hanya bisa diaktifkan untuk tanggal hari ini.')
        }

        return null
      }

      setIsGeneratingQr(true)

      try {
        const response = await generatePresensiQrRequest({ tanggal })
        const nextQr = applyQrResponse(response)

        if (showToast) {
          alert.success('QR presensi harian berhasil diaktifkan.')
        }

        return nextQr
      } catch (error) {
        setSharedQr(null)
        setQrError(error?.message || 'Gagal mengaktifkan QR presensi harian.')

        if (showToast) {
          alert.error(error?.message || 'Gagal mengaktifkan QR presensi harian.')
        }

        return null
      } finally {
        setIsGeneratingQr(false)
      }
    }, [alert, selectedDate, todayDate])

  const loadPageData = useCallback(async ({
    tanggal = selectedDate,
    activateQrIfMissing = false,
  } = {}) => {
    setIsLoading(true)
    setPageError('')

    try {
      const params = {}
      if (selectedStudentId !== 'semua') {
        params.id_siswa_tetap = selectedStudentId
      } else {
        params.tanggal = tanggal
      }

      const payload = await getPresensiListRequest(params)
      const normalizedRows = extractRows(unwrapData(payload))
        .map(normalizePresensiRow)
        .filter((row) => selectedStudentId !== 'semua' || !tanggal || row?.tanggal_jadwal_coffeeshop === tanggal)

      let dailyPayload = payload
      if (selectedStudentId !== 'semua') {
        dailyPayload = await getPresensiListRequest({ tanggal })
      }
      const normalizedDailyRows = extractRows(unwrapData(dailyPayload)).map(normalizePresensiRow)
      const nextDailyScheduleRows = normalizedDailyRows.filter((row) => Number(row.id_siswa_tetap) > 0)

      setRows(normalizedRows)
      setDailyRows(normalizedDailyRows)

      if (tanggal !== todayDate) {
        setSharedQr(null)
        setQrError('QR hanya tersedia untuk tanggal hari ini. Pilih tanggal hari ini untuk melihat atau mengaktifkan QR aktif.')
        return
      }

      try {
        const qrResponse = await getActivePresensiQrRequest({ tanggal })
        applyQrResponse(qrResponse)
      } catch (error) {
        const isQrMissing = error?.status === 404

        if (isQrMissing) {
          setSharedQr(null)
          setQrError(error?.message || 'QR presensi hari ini belum diaktifkan.')

          if (activateQrIfMissing && nextDailyScheduleRows.length > 0) {
            await handleActivateQr({ showToast: false, tanggal })
          }
        } else {
          setSharedQr(null)
          setQrError(error?.message || 'Gagal memuat QR presensi harian.')
        }
      }
    } catch (error) {
      setRows([])
      setDailyRows([])
      setSharedQr(null)
      setPageError(error?.message || 'Gagal memuat daftar presensi.')
    } finally {
      setIsLoading(false)
    }
  }, [handleActivateQr, selectedDate, selectedStudentId, todayDate])

  useEffect(() => {
    void loadPageData({
      tanggal: selectedDate,
      activateQrIfMissing: selectedDate === todayDate,
    })
  }, [loadPageData, selectedDate, todayDate])

  const handleResetFilters = () => {
    setSelectedDate(todayDate)
    setSelectedStudentId('semua')
  }

  const handleVerifyAttendance = async (row, nextStatus) => {
    const jadwalId = row?.id_jadwal_coffeeshop
    const siswaId = row?.id_siswa_tetap

    if (!jadwalId || !siswaId) {
      alert.error('Data jadwal presensi tidak valid.')
      return
    }

    if (!validatorNip) {
      alert.error('Identitas guru validator tidak tersedia.')
      return
    }

    setPendingVerifications((currentValue) => ({
      ...currentValue,
      [jadwalId]: nextStatus,
    }))

    try {
      await verifyPresensiRequest(jadwalId, siswaId, {
        status_presensi: nextStatus,
        nip_validator: validatorNip,
      })

      const syncUpdatedRow = (currentRows) =>
        currentRows.map((currentRow) =>
          currentRow?.id_jadwal_coffeeshop === jadwalId
            ? {
                ...currentRow,
                status_presensi: nextStatus,
                nip_validator_presensi: validatorNip,
                nama_validator: validatorName || currentRow?.nama_validator,
              }
            : currentRow,
        )

      setRows(syncUpdatedRow)
      setDailyRows(syncUpdatedRow)

      alert.success(
        `${row?.nama_siswa_tetap || 'Petugas'} ditandai ${nextStatus.toLowerCase()}.`,
      )
    } catch (error) {
      alert.error(error?.message || 'Gagal memperbarui status presensi.')
    } finally {
      setPendingVerifications((currentValue) => {
        const nextValue = { ...currentValue }
        delete nextValue[jadwalId]
        return nextValue
      })
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-3 p-lg-4">
      <Card className="border-0 shadow-sm">
        <CardBody className="p-3 p-lg-4 d-flex flex-column gap-4">
          <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
            <div>
              <h3 className="h5 mb-1">Daftar Presensi Petugas</h3>
              <p className="text-muted mb-0">
                Verifikasi status kehadiran langsung dari daftar kerja petugas.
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
            <Button
              variant="primary"
              size="sm"
              onClick={() => { void handleOpenQr() }}
              disabled={isLoading || isGeneratingQr || !canOpenQr || !isViewingToday}
            >
              {isGeneratingQr ? 'Menyiapkan...' : 'Buka QR'}
            </Button>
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
            <PresensiAttendanceList
              rows={scheduleRows}
              dailyRows={dailyScheduleRows}
              isLoading={isLoading}
              pageError={pageError}
              pendingVerifications={pendingVerifications}
              onVerify={handleVerifyAttendance}
            />
          </div>
        </CardBody>
      </Card>

      <Modal
        show={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title="QR Presensi Harian"
        subtitle={sharedQr?.tanggal || selectedDateLabel}
        size="lg"
        maxWidth="42rem"
      >
        <div className="d-flex flex-column gap-3">
          <div className="rounded-3 border bg-light-subtle p-3 text-center">
            {sharedQr?.image ? (
              <img
                src={sharedQr.image}
                alt="QR presensi harian"
                className="img-fluid"
                style={{ width: '100%', maxWidth: '420px' }}
              />
            ) : (
              <p className="text-muted mb-0">QR belum tersedia.</p>
            )}
          </div>
          <div className="rounded-3 border bg-light-subtle p-3">
            <div className="fw-semibold mb-2" style={{ fontSize: '1rem' }}>
              QR presensi harian coffeeshop
            </div>
            <div className="text-muted" style={{ fontSize: '0.95rem' }}>
              Berlaku untuk petugas terjadwal pada {sharedQr?.tanggal || selectedDateLabel}.
            </div>
            {sharedQr?.expiresAt ? (
              <div className="text-muted mt-2 small">
                Berlaku sampai {new Date(sharedQr.expiresAt).toLocaleString('id-ID')}
              </div>
            ) : null}
          </div>
        </div>
      </Modal>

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

export default PresensiGuru

