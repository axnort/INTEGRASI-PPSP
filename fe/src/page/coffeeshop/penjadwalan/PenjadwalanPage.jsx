import { useEffect, useState } from 'react'
import {
  createJadwalCoffeeshopGuruPendampingRequest,
  createJadwalCoffeeshopSiswaRequest,
  deleteJadwalCoffeeshopGuruPendampingRequest,
  deleteJadwalCoffeeshopSiswaRequest,
  getJadwalCoffeeshopReferenceDataRequest,
  getJadwalCoffeeshopRequest,
  updateJadwalCoffeeshopGuruPendampingRequest,
  updateJadwalCoffeeshopSiswaRequest,
} from '../../../api/coffeeshop/penjadwalan-api.js'
import CalendarFilter from '../../../components/CalendarFilter'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import PilihSiswaModal from './components/PilihSiswaModal.jsx'

const dayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat']
const positionConfig = {
  'guru-koordinator': { roleId: 7, type: 'guru' },
  'guru-depan': { roleId: 6, type: 'guru' },
  'guru-dapur': { roleId: 5, type: 'guru' },
  kasir: { roleId: 2, type: 'siswa' },
  waiter: { roleId: 4, type: 'siswa' },
  barista: { roleId: 3, type: 'siswa' },
  'barista-2': { roleId: 3, type: 'siswa' },
  'kitchen-1': { roleId: 1, type: 'siswa' },
  'kitchen-2': { roleId: 1, type: 'siswa' },
  'kitchen-3': { roleId: 1, type: 'siswa' },
}
const positionIdsByRole = {
  1: ['kitchen-1', 'kitchen-2', 'kitchen-3'],
  2: ['kasir'],
  3: ['barista', 'barista-2'],
  4: ['waiter'],
  5: ['guru-dapur'],
  6: ['guru-depan'],
  7: ['guru-koordinator'],
}
const scheduleSections = [
  {
    id: 'guru',
    title: 'Guru Pendamping',
    accentClassName: 'text-primary',
    badgeClassName: 'bg-primary-subtle text-primary',
    items: [
      { id: 'guru-depan', label: 'Pendamping Depan' },
      { id: 'guru-dapur', label: 'Pendamping Dapur' },
    ],
  },
  {
    id: 'front',
    title: 'Layanan Depan',
    accentClassName: 'text-amber-700',
    badgeClassName: 'bg-warning-subtle text-warning-emphasis',
    items: [
      { id: 'kasir', label: 'Kasir' },
      { id: 'waiter', label: 'Waiter' },
      { id: 'barista', label: 'Barista 1' },
      { id: 'barista-2', label: 'Barista 2' },
    ],
  },
  {
    id: 'kitchen',
    title: 'Dapur',
    accentClassName: 'text-emerald-700',
    badgeClassName: 'bg-success-subtle text-success',
    items: [
      { id: 'kitchen-1', label: 'Dapur 1' },
      { id: 'kitchen-2', label: 'Dapur 2' },
      { id: 'kitchen-3', label: 'Dapur 3' },
    ],
  },
]

function normalizeDate(date) {
  const nextDate = new Date(date)
  nextDate.setHours(0, 0, 0, 0)
  return nextDate
}

function getStartOfWeek(date) {
  const normalizedDate = normalizeDate(date)
  const day = normalizedDate.getDay()
  const diff = day === 0 ? 6 : day - 1
  normalizedDate.setDate(normalizedDate.getDate() - diff)
  return normalizedDate
}

function getWeekDays(date) {
  const startOfWeek = getStartOfWeek(date)

  return Array.from({ length: dayNames.length }, (_, index) => {
    const day = new Date(startOfWeek)
    day.setDate(startOfWeek.getDate() + index)
    return day
  })
}

function formatDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function buildScheduleCellKey(dateKey, positionId) {
  return `${dateKey}::${positionId}`
}

function getWeekRange(date) {
  const startOfWeek = getStartOfWeek(date)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + dayNames.length - 1)

  return {
    tanggal_mulai: formatDateKey(startOfWeek),
    tanggal_selesai: formatDateKey(endOfWeek),
  }
}

function unwrapData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

function normalizeSiswaOption(item) {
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
}

function normalizeGuruOption(item) {
  return {
    id: item?.nip_karyawan ?? '',
    sourceId: item?.nip_karyawan ?? '',
    name: item?.nama_karyawan ?? '-',
    major: item?.jabatan_fungsional || 'Guru Pendamping',
    subtitle: item?.email_karyawan || '',
    classId: '',
    className: '',
    nisn: '',
  }
}

function normalizeScheduledStaff(item, positionId) {
  const siswa = item?.siswa
  const guru = item?.guru_pendamping

  if (siswa) {
    return {
      id: siswa?.id_siswa_tetap ?? '',
      sourceId: siswa?.id_siswa_tetap ?? '',
      scheduleId: item?.id_jadwal_coffeeshop ?? null,
      type: 'siswa',
      positionId,
      name: siswa?.nama_siswa_tetap ?? '-',
      major: siswa?.jurusan_siswa_tetap || siswa?.kelas?.jurusan_label || '',
      subtitle: siswa?.nama_kelas_lengkap || siswa?.kelas?.nama_kelas_lengkap || siswa?.nisn_siswa || '',
      classId: siswa?.id_kelas ? String(siswa.id_kelas) : '',
      className: siswa?.nama_kelas_lengkap || siswa?.kelas?.nama_kelas_lengkap || siswa?.kode_kelas || '',
      nisn: siswa?.nisn_siswa || '',
    }
  }

  return {
    id: guru?.nip_karyawan ?? '',
    sourceId: guru?.nip_karyawan ?? '',
    scheduleId: item?.id_jadwal_coffeeshop ?? null,
    type: 'guru',
    positionId,
    name: guru?.nama_karyawan ?? '-',
    major: item?.role_coffeeshop?.nama_role_coffeeshop || 'Guru Pendamping',
    subtitle: guru?.nip_karyawan || '',
    classId: '',
    className: '',
    nisn: '',
  }
}

async function getReferenceData() {
  const payload = await getJadwalCoffeeshopReferenceDataRequest()
  const data = unwrapData(payload) ?? {}

  return {
    siswa: Array.isArray(data?.siswa) ? data.siswa.map(normalizeSiswaOption) : [],
    guru: Array.isArray(data?.guru) ? data.guru.map(normalizeGuruOption) : [],
  }
}

async function getSiswaList() {
  const references = await getReferenceData()
  return references.siswa
}

async function getGuruList() {
  const references = await getReferenceData()
  return references.guru
}

async function getScheduleData(date) {
  const payload = await getJadwalCoffeeshopRequest(getWeekRange(date))
  const rows = unwrapData(payload)
  const nextSchedule = {}

  const groupedByDateAndRole = (Array.isArray(rows) ? rows : []).reduce((groups, item) => {
    const dateKey = String(item?.tanggal_jadwal_coffeeshop || '').trim()
    const roleId = Number(item?.role_coffeeshop?.id_role_coffeeshop ?? 0)

    if (!dateKey || !roleId) {
      return groups
    }

    const groupKey = `${dateKey}::${roleId}`
    const currentItems = groups.get(groupKey) ?? []
    currentItems.push(item)
    groups.set(groupKey, currentItems)

    return groups
  }, new Map())

  groupedByDateAndRole.forEach((items, groupKey) => {
    const [dateKey, roleIdString] = groupKey.split('::')
    const roleId = Number(roleIdString)
    const positionIds = positionIdsByRole[roleId] ?? []

    items
      .slice()
      .sort((firstItem, secondItem) =>
        Number(firstItem?.id_jadwal_coffeeshop ?? 0) - Number(secondItem?.id_jadwal_coffeeshop ?? 0),
      )
      .forEach((item, index) => {
        const positionId = positionIds[index]

        if (!positionId) {
          return
        }

        if (!nextSchedule[dateKey]) {
          nextSchedule[dateKey] = {}
        }

        nextSchedule[dateKey][positionId] = normalizeScheduledStaff(item, positionId)
      })
  })

  return nextSchedule
}

async function reloadWeekSchedule(date, setScheduleData) {
  const refreshedSchedule = await getScheduleData(date)
  setScheduleData(refreshedSchedule ?? {})
}

async function upsertScheduledStaff(dateKey, positionId, staff, currentSchedule) {
  const position = positionConfig[positionId]

  if (!position) {
    throw new Error('Posisi jadwal tidak dikenali.')
  }

  const existingSchedule = currentSchedule?.[dateKey]?.[positionId]

  if (position.type === 'guru') {
    const body = {
      id_role_coffeeshop: position.roleId,
      nip_karyawan: String(staff?.sourceId ?? staff?.id ?? '').trim(),
      tanggal_jadwal_coffeeshop: dateKey,
    }

    if (!body.nip_karyawan) {
      throw new Error('Guru pendamping belum dipilih.')
    }

    if (existingSchedule?.scheduleId) {
      return updateJadwalCoffeeshopGuruPendampingRequest(existingSchedule.scheduleId, body)
    }

    return createJadwalCoffeeshopGuruPendampingRequest(body)
  }

  const body = {
    id_role_coffeeshop: position.roleId,
    id_siswa_tetap: Number(staff?.sourceId ?? staff?.id ?? 0),
    tanggal_jadwal_coffeeshop: dateKey,
  }

  if (!body.id_siswa_tetap) {
    throw new Error('Siswa belum dipilih.')
  }

  if (existingSchedule?.scheduleId) {
    return updateJadwalCoffeeshopSiswaRequest(existingSchedule.scheduleId, body)
  }

  return createJadwalCoffeeshopSiswaRequest(body)
}

async function deleteScheduledStaff(dateKey, positionId, currentSchedule) {
  const existingSchedule = currentSchedule?.[dateKey]?.[positionId]

  if (!existingSchedule?.scheduleId) {
    throw new Error('Jadwal tidak ditemukan.')
  }

  if (existingSchedule.type === 'guru') {
    return deleteJadwalCoffeeshopGuruPendampingRequest(existingSchedule.scheduleId)
  }

  return deleteJadwalCoffeeshopSiswaRequest(existingSchedule.scheduleId)
}

function PenjadwalanPage({
  readOnly = false,
}) {
  const alert = useAlert()
  const { role } = useCoffeeshopAuth()
  const [startDate, setStartDate] = useState(() => getStartOfWeek(new Date()))
  const [scheduleData, setScheduleData] = useState({})
  const [mutatingCellKeys, setMutatingCellKeys] = useState(() => new Set())
  const [selectedPosition, setSelectedPosition] = useState(null)
  const [selectedDay, setSelectedDay] = useState(null)
  const [isPilihSiswaOpen, setIsPilihSiswaOpen] = useState(false)
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(true)
  const [siswaOptions, setSiswaOptions] = useState([])
  const [guruOptions, setGuruOptions] = useState([])
  const [isLoadingStaff, setIsLoadingStaff] = useState(false)
  const [staffError, setStaffError] = useState('')
  const [pendingSelectedStaffId, setPendingSelectedStaffId] = useState('')
  const isReadOnly = readOnly || role !== 'guru_koordinator'

  const positions = [
    { id: 'guru-depan', label: 'Guru Pendamping Depan', type: 'guru', location: 'front' },
    { id: 'guru-dapur', label: 'Guru Pendamping Dapur', type: 'guru', location: 'kitchen' },
    { id: 'kasir', label: 'Kasir', type: 'siswa', location: 'front', major: 'Kuliner' },
    { id: 'waiter', label: 'Waiter', type: 'siswa', location: 'front', major: 'Kuliner' },
    { id: 'barista', label: 'Barista', type: 'siswa', location: 'front', major: 'Perhotelan' },
    { id: 'barista-2', label: 'Barista', type: 'siswa', location: 'front', major: 'Perhotelan' },
    { id: 'kitchen-1', label: 'Dapur', type: 'siswa', location: 'kitchen', major: 'Kuliner' },
    { id: 'kitchen-2', label: 'Dapur', type: 'siswa', location: 'kitchen', major: 'Kuliner' },
    { id: 'kitchen-3', label: 'Dapur', type: 'siswa', location: 'kitchen', major: 'Kuliner' },
  ]

  const weekDays = getWeekDays(startDate)
  const selectedPositionConfig =
    positions.find((position) => position.id === selectedPosition) ?? null
  const resolvedSiswaOptions = isReadOnly ? [] : siswaOptions
  const resolvedGuruOptions = isReadOnly ? [] : guruOptions
  const resolvedStaffError = isReadOnly ? '' : staffError
  const resolvedIsLoadingStaff = isReadOnly ? false : isLoadingStaff
  const availableStaff =
    selectedPositionConfig?.type === 'guru'
      ? resolvedGuruOptions
      : resolvedSiswaOptions.filter((siswa) => {
          if (!selectedPositionConfig?.major) {
            return true
          }
          const major = String(siswa?.major ?? '').trim().toLowerCase()
          const targetMajor = String(selectedPositionConfig.major).trim().toLowerCase()
          const normalizedMajor = major === 'tata boga' ? 'kuliner' : major
          return normalizedMajor === targetMajor
        })

  const activeModalCellKey =
    selectedDay && selectedPosition
      ? buildScheduleCellKey(formatDateKey(selectedDay), selectedPosition)
      : ''
  const isSubmittingSelectedStaff = activeModalCellKey
    ? mutatingCellKeys.has(activeModalCellKey)
    : false
  useEffect(() => {
    let isCancelled = false

    const loadSchedule = async () => {
      setIsLoadingSchedule(true)

      try {
        const data = await getScheduleData(startDate)

        if (isCancelled) {
          return
        }

        setScheduleData(data ?? {})
        setMutatingCellKeys(new Set())
      } catch (error) {
        if (isCancelled) {
          return
        }

        setScheduleData({})
        setMutatingCellKeys(new Set())
        alert.error(error?.message || 'Gagal memuat jadwal.')
      } finally {
        if (!isCancelled) {
          setIsLoadingSchedule(false)
        }
      }
    }

    loadSchedule()

    return () => {
      isCancelled = true
    }
  }, [alert, startDate])

  useEffect(() => {
    if (isReadOnly) return undefined

    let isCancelled = false

    const loadStaffOptions = async () => {
      setIsLoadingStaff(true)
      setStaffError('')

      try {
        const [siswaList, guruList] = await Promise.all([
          getSiswaList(),
          getGuruList(),
        ])

        if (isCancelled) {
          return
        }

        setSiswaOptions(Array.isArray(siswaList) ? siswaList : [])
        setGuruOptions(Array.isArray(guruList) ? guruList : [])
      } catch (error) {
        if (isCancelled) {
          return
        }

        setSiswaOptions([])
        setGuruOptions([])
        setStaffError(error?.message || 'Gagal memuat daftar staf.')
        alert.error(error?.message || 'Gagal memuat daftar staf.')
      } finally {
        if (!isCancelled) {
          setIsLoadingStaff(false)
        }
      }
    }

    loadStaffOptions()

    return () => {
      isCancelled = true
    }
  }, [alert, isReadOnly])

  const closePilihSiswaModal = () => {
    setIsPilihSiswaOpen(false)
    setSelectedPosition(null)
    setSelectedDay(null)
    setPendingSelectedStaffId('')
  }

  const handleAddStaff = (day, positionId) => {
    if (isReadOnly) {
      return
    }

    setSelectedDay(day)
    setSelectedPosition(positionId)
    setIsPilihSiswaOpen(true)
  }

  const handleSelectStudent = async (student) => {
    if (!selectedDay || !selectedPosition) {
      return
    }

    const dateKey = formatDateKey(selectedDay)
    const cellKey = buildScheduleCellKey(dateKey, selectedPosition)

    if (mutatingCellKeys.has(cellKey)) {
      return
    }

    setMutatingCellKeys((prev) => {
      if (prev.has(cellKey)) {
        return prev
      }

      const next = new Set(prev)
      next.add(cellKey)
      return next
    })
    setPendingSelectedStaffId(String(student?.id ?? ''))

    try {
      const result = await upsertScheduledStaff(dateKey, selectedPosition, student, scheduleData)

      await reloadWeekSchedule(startDate, setScheduleData)
      closePilihSiswaModal()
      alert.success(result?.message || 'Jadwal berhasil diperbarui.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menambahkan jadwal.')
    } finally {
      setPendingSelectedStaffId('')
      setMutatingCellKeys((prev) => {
        if (!prev.has(cellKey)) {
          return prev
        }

        const next = new Set(prev)
        next.delete(cellKey)
        return next
      })
    }
  }

  const handleRemoveStaff = async (day, positionId) => {
    if (isReadOnly) {
      return
    }

    const dateKey = formatDateKey(day)
    const cellKey = buildScheduleCellKey(dateKey, positionId)
    const staff = getStaffForDay(day, positionId)
    const positionConfig = positions.find((position) => position.id === positionId)

    if (!staff) {
      return
    }

    if (mutatingCellKeys.has(cellKey)) {
      return
    }

    const confirmation = await alert.confirm({
      title: 'Hapus jadwal?',
      message: `Jadwal "${staff.name}" akan dihapus dari ${positionConfig?.label || 'posisi ini'}.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmation) {
      return
    }

    setMutatingCellKeys((prev) => {
      if (prev.has(cellKey)) {
        return prev
      }

      const next = new Set(prev)
      next.add(cellKey)
      return next
    })

    try {
      const result = await deleteScheduledStaff(dateKey, positionId, scheduleData)

      await reloadWeekSchedule(startDate, setScheduleData)
      alert.success(result?.message || 'Jadwal berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus jadwal.')
    } finally {
      setMutatingCellKeys((prev) => {
        if (!prev.has(cellKey)) {
          return prev
        }

        const next = new Set(prev)
        next.delete(cellKey)
        return next
      })
    }
  }

  const getStaffForDay = (day, positionId) => {
    const dateKey = formatDateKey(day)
    return scheduleData[dateKey]?.[positionId] || null
  }

  const isDeletingStaff = (day, positionId) => {
    const dateKey = formatDateKey(day)
    return mutatingCellKeys.has(buildScheduleCellKey(dateKey, positionId))
  }

  const renderStaffCell = (day, positionId, positionLabel) => {
    const staff = getStaffForDay(day, positionId)
    const isDeleting = isDeletingStaff(day, positionId)

    return (
      <div key={positionId} className="flex flex-col gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          {positionLabel}
        </div>
        <div className="flex flex-col gap-2">
          {staff ? (
            <div className={`rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm transition ${isDeleting ? 'opacity-70' : 'hover:border-slate-300 hover:shadow-md'
              }`}>
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold leading-5 text-slate-900 break-words">
                    {staff.name}
                  </div>
                  <div className="mt-1 text-[12px] leading-5 text-slate-500 break-words">
                    {staff.major || 'Petugas Coffee Shop'}
                  </div>
                  {staff.subtitle ? (
                    <div className="mt-1 text-[10px] leading-4 text-slate-400 break-words">{staff.subtitle}</div>
                  ) : null}
                  <div className="mt-2.5">
                    <span className="inline-flex rounded-full bg-brand-primary-50 px-2 py-1 text-[10px] font-semibold text-brand-primary-600">
                      Terjadwal
                    </span>
                  </div>
                </div>
                {isReadOnly ? null : (
                  <button
                    type="button"
                    className="flex-shrink-0 rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => handleRemoveStaff(day, positionId)}
                    aria-label={isDeleting ? 'Menghapus' : 'Hapus'}
                    disabled={isDeleting}
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                )}
              </div>
              {isDeleting ? (
                <div className="mt-2 text-[10px] font-medium text-brand-primary-600">
                  Menghapus jadwal...
                </div>
              ) : null}
            </div>
          ) : (
            isReadOnly ? (
              <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-[11px] text-slate-400">
                Belum dijadwalkan
              </div>
            ) : (
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-brand-primary-200 bg-white px-3 py-3 text-[11px] font-medium text-brand-primary-600 transition hover:border-brand-primary-400 hover:bg-brand-primary-50"
                onClick={() => handleAddStaff(day, positionId)}
              >
                <i className="bi bi-plus-lg"></i>
                <span>Tambah Petugas</span>
              </button>
            )
          )}
        </div>
      </div>
    )
  }

  const totalAssigned = Object.values(scheduleData).reduce((count, dailySchedule) => {
    if (!dailySchedule || typeof dailySchedule !== 'object') {
      return count
    }

    return count + Object.values(dailySchedule).filter(Boolean).length
  }, 0)

  const totalSlots = weekDays.length * positions.length
  const totalUnassigned = Math.max(totalSlots - totalAssigned, 0)

  return (
    <div className="flex flex-1 flex-col gap-5 p-4 lg:p-6">
      <div className="rounded-[24px] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#f8fbff_0%,#ffffff_55%,#eef4ff_100%)] px-5 py-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="xl:flex-shrink-0">
              <CalendarFilter
                date={startDate}
                onDateChange={setStartDate}
                locale="id-ID"
                selectionMode="week"
                weekStartsOn={1}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-3 border-t border-slate-100 px-5 py-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Slot Terisi
            </div>
            <div className="mt-1.5 text-xl font-bold text-slate-900">{totalAssigned}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Slot Kosong
            </div>
            <div className="mt-1.5 text-xl font-bold text-slate-900">{totalUnassigned}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Total Pos
            </div>
            <div className="mt-1.5 text-xl font-bold text-slate-900">{positions.length}</div>
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-slate-200 bg-white p-3 shadow-sm lg:p-4">
        {isLoadingSchedule ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm font-medium text-slate-500">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-brand-primary-500" />
            <span>Memuat jadwal mingguan...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div
              className="grid gap-3 pb-2"
              style={{ gridTemplateColumns: `repeat(${weekDays.length}, minmax(250px, 1fr))` }}
            >
              {weekDays.map((day, dayIndex) => {
                const dayName = dayNames[dayIndex]
                const dateStr = day.toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })

                return (
                  <section
                    key={dayIndex}
                    className="flex min-h-full flex-col rounded-[20px] border border-slate-200 bg-slate-50/80 p-3 shadow-sm"
                  >
                    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm">
                      <div className="text-[13px] font-bold text-slate-900">{dayName}</div>
                      <div className="mt-1 text-[11px] text-slate-500">{dateStr}</div>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col gap-3">
                      {scheduleSections.map((section) => (
                        <div
                          key={section.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                        >
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div className={`text-[13px] font-bold ${section.accentClassName}`}>
                              {section.title}
                            </div>
                            <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${section.badgeClassName}`}>
                              {section.items.length} Slot
                            </span>
                          </div>
                          <div className="flex flex-col gap-3">
                            {section.items.map((item) => renderStaffCell(day, item.id, item.label))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {isReadOnly ? null : (
        <PilihSiswaModal
          key={selectedPositionConfig?.type || 'siswa'}
          isOpen={isPilihSiswaOpen}
          onClose={closePilihSiswaModal}
          onSelect={handleSelectStudent}
          positionType={selectedPositionConfig?.type}
          staffList={availableStaff}
          isLoading={resolvedIsLoadingStaff}
          isSubmittingSelection={isSubmittingSelectedStaff}
          pendingStaffId={pendingSelectedStaffId}
          errorMessage={resolvedStaffError}
        />
      )}
    </div>
  )
}

export default PenjadwalanPage
