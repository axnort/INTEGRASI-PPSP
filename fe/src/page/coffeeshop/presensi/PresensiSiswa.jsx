import { useCallback, useEffect, useMemo, useState } from 'react'
import { getJadwalCoffeeshopRequest } from '../../../api/coffeeshop/penjadwalan-api.js'
import Button from '../../../components/ui/Button.jsx'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { scanPresensiQrRequest } from '../../../api/coffeeshop/presensi-api.js'
import QrScannerPanel from './QrScannerPanel'

const todayKey = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const formatDisplayDate = (value) =>
  new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))

const normalizeStatus = (value) => {
  const status = String(value ?? '').trim().toUpperCase()
  return status || 'BELUM HADIR'
}

const isAttendanceDone = (status) => ['HADIR', 'TERLAMBAT'].includes(normalizeStatus(status))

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

const normalizeFetchedSchedule = (item) => {
  const roleLabel = String(
    item?.role_label
      ?? item?.nama_role_coffeeshop
      ?? item?.role_coffeeshop?.nama_role_coffeeshop
      ?? '',
  ).trim()

  return {
    id_jadwal: Number(item?.id_jadwal ?? item?.id_jadwal_coffeeshop ?? 0),
    tanggal: String(
      item?.tanggal
      ?? item?.tanggal_jadwal_coffeeshop
      ?? '',
    ).slice(0, 10),
    status_presensi: item?.status_presensi ?? '',
    role_label: roleLabel,
    nama_role_coffeeshop: roleLabel,
    role_key: String(item?.role_key ?? '').trim().toLowerCase(),
  }
}

function CheckCircleIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12l2 2 4-4" />
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
    </svg>
  )
}

function AlertCircleIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
    </svg>
  )
}

function CameraIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  )
}

function RefreshIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
      <path d="M3 21v-5h5" />
      <path d="M3 12A9 9 0 0 1 18.5 5.7L21 8" />
      <path d="M16 8h5V3" />
    </svg>
  )
}

function SummaryItem({ label, value, tone = 'default' }) {
  const toneClassName = {
    success: 'text-success',
    warning: 'text-warning',
    default: 'text-primary',
  }[tone] || 'text-primary'

  return (
    <div className="rounded border bg-light-subtle px-3 py-2">
      <div className="small text-muted">{label}</div>
      <div className={`fw-semibold ${toneClassName}`}>{value}</div>
    </div>
  )
}

const formatRoleLabel = (schedule) => {
  const directLabel = String(
    schedule?.role_label
      ?? schedule?.nama_role_coffeeshop
      ?? '',
  ).trim()

  if (directLabel) {
    return directLabel
  }

  const roleKey = String(schedule?.role_key ?? '').trim().toLowerCase()

  const fallbackLabels = {
    kasir: 'Kasir',
    waiter: 'Waiter',
    barista: 'Barista',
    kitchen: 'Kitchen',
    guru_pendamping: 'Guru Pendamping',
    guru_koordinator: 'Guru Koordinator',
  }

  return fallbackLabels[roleKey] || '-'
}

const getStatusAppearance = (status) => {
  const normalizedStatus = normalizeStatus(status)

  if (normalizedStatus === 'HADIR' || normalizedStatus === 'TERLAMBAT') {
    return {
      label: normalizedStatus === 'TERLAMBAT' ? 'Terlambat' : 'Hadir',
      className: 'bg-[#edf8ef] text-[#2f7a45] border-[#cde7d4]',
    }
  }

  if (normalizedStatus === 'IZIN' || normalizedStatus === 'SAKIT') {
    return {
      label: normalizedStatus === 'IZIN' ? 'Izin' : 'Sakit',
      className: 'bg-[#fff7e9] text-[#a06a15] border-[#f3ddb0]',
    }
  }

  return {
    label: normalizedStatus === 'TIDAK HADIR' ? 'Tidak Hadir' : 'Belum Hadir',
    className: 'bg-[#fff1f2] text-[#b63b4b] border-[#f1c6cd]',
  }
}

function PresensiPetugasView() {
  const {
    session: authSession,
    access: authAccess,
    actor,
    refreshSession: refreshAuthSession,
  } = useCoffeeshopAuth()
  const [isScannerOpen, setIsScannerOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [scheduleRows, setScheduleRows] = useState([])
  const [hasLoadedSchedules, setHasLoadedSchedules] = useState(false)
  const [isLoadingSchedules, setIsLoadingSchedules] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const sessionScheduleList = authAccess?.jadwal_hari_ini
  const sessionSchedules = useMemo(
    () => (Array.isArray(sessionScheduleList) ? sessionScheduleList : []),
    [sessionScheduleList],
  )
  const activeDate = authAccess?.login_date || todayKey()
  const actorType = String(actor?.actor_type ?? authSession?.actor?.actor_type ?? '').trim().toLowerCase()
  const actorId = String(actor?.id ?? authSession?.actor?.id ?? '').trim()
  const actorScheduleFilters = useMemo(() => {
    const nextFilters = {
      tanggal_mulai: activeDate,
      tanggal_selesai: activeDate,
    }

    if (actorType === 'karyawan' && actorId) {
      return {
        ...nextFilters,
        nip_karyawan: actorId,
      }
    }

    const siswaId = Number(actorId)

    if (Number.isFinite(siswaId) && siswaId > 0) {
      return {
        ...nextFilters,
        id_siswa_tetap: siswaId,
      }
    }

    return nextFilters
  }, [activeDate, actorId, actorType])
  const canFetchActorSchedules = useMemo(() => {
    if (actorType === 'karyawan') {
      return actorId !== ''
    }

    const siswaId = Number(actorId)
    return Number.isFinite(siswaId) && siswaId > 0
  }, [actorId, actorType])
  const schedules = useMemo(() => {
    if (hasLoadedSchedules) {
      return scheduleRows
    }

    return sessionSchedules
  }, [hasLoadedSchedules, scheduleRows, sessionSchedules])
  const primarySchedule = schedules[0] ?? null
  const primaryStatusAppearance = getStatusAppearance(primarySchedule?.status_presensi)
  const isPrimaryAttendanceDone = isAttendanceDone(primarySchedule?.status_presensi)
  const roleSummary = useMemo(() => {
    const labels = schedules
      .map(formatRoleLabel)
      .filter((label) => label && label !== '-')

    return [...new Set(labels)]
  }, [schedules])

  const summary = useMemo(() => {
    const hadirCount = schedules.filter((schedule) => isAttendanceDone(schedule?.status_presensi)).length

    return {
      total: schedules.length,
      hadir: hadirCount,
      belum: Math.max(schedules.length - hadirCount, 0),
      selesai: schedules.length > 0 && hadirCount === schedules.length,
    }
  }, [schedules])
  const canOpenScanner = !summary.selesai

  const alert = useAlert()

  const loadSchedules = useCallback(async () => {
    if (!activeDate || !canFetchActorSchedules) {
      setScheduleRows([])
      setHasLoadedSchedules(false)
      setScheduleError('')
      return []
    }

    setIsLoadingSchedules(true)
    setScheduleError('')

    try {
      const response = await getJadwalCoffeeshopRequest(actorScheduleFilters)
      const nextRows = extractRows(unwrapData(response)).map(normalizeFetchedSchedule)

      setScheduleRows(nextRows)
      setHasLoadedSchedules(true)

      return nextRows
    } catch (error) {
      setScheduleError(error?.message || 'Gagal memuat jadwal petugas hari ini.')
      throw error
    } finally {
      setIsLoadingSchedules(false)
    }
  }, [activeDate, actorScheduleFilters, canFetchActorSchedules])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadSchedules().catch(() => {})
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadSchedules])

  const syncAttendanceState = async () => {
    const syncTasks = await Promise.allSettled([
      refreshAuthSession(),
      loadSchedules(),
    ])

    const isAnyTaskFulfilled = syncTasks.some((result) => result.status === 'fulfilled')

    if (!isAnyTaskFulfilled) {
      const firstRejectedTask = syncTasks.find((result) => result.status === 'rejected')
      throw firstRejectedTask?.reason ?? new Error('Gagal memuat ulang status presensi.')
    }
  }

  const refreshSession = async ({ showFeedback = false } = {}) => {
    try {
      await syncAttendanceState()
      if (showFeedback) {
        alert.success('Status presensi berhasil diperbarui.')
      }
      return true
    } catch (error) {
      if (showFeedback) {
        alert.error(error?.message || 'Gagal memuat ulang status presensi.')
      }
      throw error
    }
  }

  const handleDetectedPayload = async (payload) => {
    setIsSubmitting(true)

    try {
      await scanPresensiQrRequest({ payload })

      try {
        await refreshSession()
      } catch {
        alert.info('Presensi sudah tercatat, tetapi status terbaru belum berhasil dimuat ulang.')
      }

      setIsScannerOpen(false)
      alert.success('Presensi berhasil dicatat.')
    } catch (error) {
      alert.error(error?.message || 'Gagal memproses presensi.')
      throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="d-flex flex-column gap-4 p-3 p-lg-4">
      <Card className="border-0 shadow-sm">
        <CardBody className="p-3 p-lg-4">
          <div className="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3">
            <div>
              <div className="small text-uppercase text-muted fw-semibold mb-1">
                Presensi Petugas
              </div>
              <h2 className="h5 mb-1">Scan QR Presensi Harian</h2>
              <p className="text-muted mb-0">
                {formatDisplayDate(activeDate)}
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <span className="badge text-bg-light border text-secondary px-3 py-2 rounded-pill">
                {summary.total} jadwal
              </span>
              <span className="badge text-bg-light border text-secondary px-3 py-2 rounded-pill">
                {roleSummary.length ? roleSummary.join(', ') : 'Belum ada peran'}
              </span>
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="row g-4">
        <div className="col-12 col-xl-7">
          <Card className="border-0 shadow-sm h-100">
            <CardBody className="p-3 p-lg-4">
              <div className="d-flex flex-column flex-lg-row align-items-lg-start justify-content-between gap-3">
                <div>
                  <div className="small text-uppercase text-muted fw-semibold mb-2">
                    Status presensi terbaru
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <span className={`d-inline-flex align-items-center justify-content-center rounded-circle ${
                      isPrimaryAttendanceDone ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'
                    }`} style={{ width: 40, height: 40 }}>
                      {isPrimaryAttendanceDone ? (
                        <CheckCircleIcon className="h-5 w-5" />
                      ) : (
                        <AlertCircleIcon className="h-5 w-5" />
                      )}
                    </span>
                    <div>
                      <h3 className={`h4 mb-0 ${isPrimaryAttendanceDone ? 'text-success' : 'text-warning'}`}>
                        {primaryStatusAppearance.label}
                      </h3>
                      <p className="text-muted mb-0">
                        {summary.total > 0
                          ? `${summary.hadir} hadir, ${summary.belum} belum hadir.`
                          : scheduleError || 'Belum ada jadwal terdaftar untuk hari ini.'}
                      </p>
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void refreshSession({ showFeedback: true })}
                  disabled={isLoadingSchedules || isSubmitting}
                  className="d-inline-flex align-items-center justify-content-center gap-2"
                >
                  <RefreshIcon className="h-4 w-4" />
                  {isLoadingSchedules ? 'Memuat...' : 'Refresh'}
                </Button>
              </div>

              <div className="row g-3 mt-3">
                <div className="col-12 col-sm-4">
                  <SummaryItem label="Total Jadwal" value={summary.total} />
                </div>
                <div className="col-12 col-sm-4">
                  <SummaryItem label="Sudah Hadir" value={summary.hadir} tone="success" />
                </div>
                <div className="col-12 col-sm-4">
                  <SummaryItem label="Belum Hadir" value={summary.belum} tone="warning" />
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="col-12 col-xl-5">
          <Card className="border-0 shadow-sm h-100">
            <CardBody className="p-3 p-lg-4 d-flex flex-column justify-content-between gap-4">
              <div>
                <div className="small text-uppercase text-muted fw-semibold mb-2">
                  Scanner
                </div>
                <h3 className="h5 mb-2">Scanner Presensi</h3>
                <p className="text-muted mb-0">
                  Gunakan kamera perangkat ini untuk scan QR presensi yang ditampilkan oleh guru.
                </p>
                {isLoadingSchedules ? (
                  <p className="small text-muted mt-2 mb-0">Memuat ulang jadwal petugas hari ini...</p>
                ) : null}
              </div>

              {canOpenScanner ? (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => setIsScannerOpen(true)}
                  disabled={isSubmitting || isLoadingSchedules}
                  className="d-inline-flex align-items-center justify-content-center gap-2 align-self-start"
                >
                  <CameraIcon className="h-4 w-4" />
                  Scan QR Guru
                </Button>
              ) : (
                <div className="alert alert-success mb-0">
                  Presensi untuk seluruh jadwal hari ini sudah tercatat.
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <QrScannerPanel
        isOpen={canOpenScanner && isScannerOpen}
        isSubmitting={isSubmitting}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleDetectedPayload}
      />
    </div>
  )
}

export default PresensiPetugasView
