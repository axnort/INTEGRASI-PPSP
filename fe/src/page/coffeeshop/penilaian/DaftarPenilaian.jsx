import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import ActionMenu from '../../../components/ActionMenu.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import {
  createNilaiKinerjaRequest,
  deleteNilaiKinerjaRequest,
  getNilaiKinerjaListRequest,
  requestJadwalSiswa,
  updateNilaiKinerjaRequest,
} from '../../../api/coffeeshop/nilai-kinerja-api.js'
import PenilaianFormModal from './components/PenilaianFormModal.jsx'
import PenilaianStatusBadge from './components/PenilaianStatusBadge.jsx'
import {
  formatDateKey,
  getPendampingHistoryRows,
  getReferenceDate,
} from './services/nilaiKinerjaService'

function unwrapData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

function extractRows(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  if (!payload || typeof payload !== 'object') {
    return []
  }

  if (Array.isArray(payload.items)) {
    return payload.items
  }

  if (Array.isArray(payload.rows)) {
    return payload.rows
  }

  if (Array.isArray(payload.data)) {
    return payload.data
  }

  if ('data' in payload) {
    return extractRows(payload.data)
  }

  return []
}

function formatDateLabel(value) {
  const rawValue = String(value ?? '').trim()

  if (!rawValue) {
    return '-'
  }

  const parsedDate = new Date(rawValue)

  if (Number.isNaN(parsedDate.getTime())) {
    return rawValue
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsedDate)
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

function SubmissionStatusBadge({ status }) {
  const className =
    status === 'Tersubmit'
      ? 'bg-primary-subtle text-primary'
      : status === 'Draft'
        ? 'bg-warning-subtle text-warning'
        : 'bg-secondary-subtle text-secondary'

  return (
    <span className={`badge rounded-pill fw-semibold ${className}`.trim()}>
      {status}
    </span>
  )
}

function normalizeNilaiRow(item, index = 0) {
  const detailPenilaian = Array.isArray(item?.detail_penilaian)
    ? item.detail_penilaian
    : []
  const nilaiAkhir = Number(item?.nilai_kinerja)
  const tanggal = String(item?.jadwal?.tanggal_jadwal_coffeeshop ?? '').slice(0, 10)

  return {
    id: Number(item?.id_nilai_kinerja ?? 0) || `nilai-${index}`,
    nilaiId: Number(item?.id_nilai_kinerja ?? 0),
    jadwalId: Number(item?.jadwal?.id_jadwal_coffeeshop ?? 0),
    siswaId: Number(item?.siswa?.id_siswa_tetap ?? 0),
    namaSiswa: String(item?.siswa?.nama_siswa_tetap ?? '-').trim() || '-',
    kelas: String(
      item?.siswa?.nama_kelas_lengkap
      ?? item?.siswa?.kelas?.nama_kelas_lengkap
      ?? item?.siswa?.kelas?.kode_kelas
      ?? '-',
    ).trim() || '-',
    role: String(item?.jadwal?.role_coffeeshop?.nama_role_coffeeshop ?? '-').trim() || '-',
    tanggal,
    tanggalLabel: formatDateLabel(tanggal),
    nilaiAkhir: Number.isFinite(nilaiAkhir) ? nilaiAkhir : 0,
    nilaiAkhirLabel: formatNumber(nilaiAkhir),
    isVerified: Boolean(item?.is_verified),
    statusLabel: item?.is_verified ? 'Diverifikasi' : 'Menunggu Verifikasi',
    catatan: String(item?.ket_kinerja ?? '').trim(),
    validatorNama: String(item?.validator_koordinator?.nama_karyawan ?? '').trim(),
    validatorNip: String(item?.validator_koordinator?.nip_karyawan ?? '').trim(),
    detailPenilaian: detailPenilaian.map((detail, detailIndex) => ({
      id: Number(detail?.id_dt_penilaian_kinerja ?? 0) || `${index}-${detailIndex}`,
      kategori: String(detail?.kategori ?? '-').trim() || '-',
      elemenKompetensi: String(detail?.elemen_kompetensi ?? '-').trim() || '-',
      nilai: Number(detail?.nilai ?? 0),
      capaian: String(detail?.capaian ?? '').trim(),
      keterangan: String(detail?.keterangan ?? '').trim(),
    })),
    hasAssessment: (
      detailPenilaian.length > 0 ||
      (item && item.hasOwnProperty('nilai_kinerja') && item.nilai_kinerja !== null) ||
      (String(item?.ket_kinerja ?? '').trim() && !String(item?.ket_kinerja ?? '').toLowerCase().includes('placeholder otomatis'))
    ),
  }
}

function normalizeScheduleOption(item, index = 0) {
  const scheduleId = Number(item?.id_jadwal_coffeeshop ?? item?.id ?? 0)
  const siswa = item?.siswa ?? {}
  const kelas = String(
    siswa?.nama_kelas_lengkap
    ?? siswa?.kelas?.nama_kelas_lengkap
    ?? siswa?.kelas?.kode_kelas
    ?? '-',
  ).trim() || '-'
  const roleLabel = String(item?.role_coffeeshop?.nama_role_coffeeshop ?? '-').trim() || '-'
  const studentName = String(siswa?.nama_siswa_tetap ?? '-').trim() || '-'
  const tanggal = String(item?.tanggal_jadwal_coffeeshop ?? '').slice(0, 10)
  const tanggalLabel = formatDateLabel(tanggal)

  return {
    id: scheduleId || `schedule-${index}`,
    value: String(scheduleId || ''),
    label: `${studentName} - ${kelas} - ${roleLabel} - ${tanggalLabel}`,
    studentName,
    className: kelas,
    roleLabel,
    tanggal,
    tanggalLabel,
  }
}

function sortRows(rows, sortConfig) {
  if (!Array.isArray(rows) || rows.length === 0 || !sortConfig?.key) {
    return Array.isArray(rows) ? rows : []
  }

  const directionMultiplier = sortConfig.direction === 'desc' ? -1 : 1

  return [...rows].sort((firstRow, secondRow) => {
    let firstValue = firstRow?.[sortConfig.key]
    let secondValue = secondRow?.[sortConfig.key]

    if (firstValue === null || firstValue === undefined) firstValue = ''
    if (secondValue === null || secondValue === undefined) secondValue = ''

    if (typeof firstValue === 'string') firstValue = firstValue.toLowerCase()
    if (typeof secondValue === 'string') secondValue = secondValue.toLowerCase()

    if (firstValue < secondValue) return -1 * directionMultiplier
    if (firstValue > secondValue) return 1 * directionMultiplier
    return 0
  })
}

function matchesSearch(row, searchText, startDate, endDate, selectedStatus, selectedStudentId) {
  const normalizedQuery = String(searchText ?? '').trim().toLowerCase()
  const normalizedStatus = String(selectedStatus ?? '').trim().toLowerCase()
  const studentFilterId = Number(selectedStudentId)
  const hasStudentFilter = !Number.isNaN(studentFilterId)

  if (!hasStudentFilter) {
    if (startDate && row.tanggal < startDate) {
      return false
    }
    if (endDate && row.tanggal > endDate) {
      return false
    }
  }

  if (normalizedStatus === 'verified' && !row.isVerified) {
    return false
  }

  if (normalizedStatus === 'pending' && row.isVerified) {
    return false
  }

  if (hasStudentFilter && row.siswaId !== studentFilterId) {
    return false
  }

  if (!normalizedQuery) {
    return true
  }

  const detailText = row.detailPenilaian
    .map((detail) => [
      detail.kategori,
      detail.elemenKompetensi,
      detail.capaian,
      detail.keterangan,
      detail.nilai,
    ].join(' '))
    .join(' ')

  return [
    row.nilaiId,
    row.namaSiswa,
    row.kelas,
    row.role,
    row.tanggal,
    row.tanggalLabel,
    row.nilaiAkhirLabel,
    row.statusLabel,
    row.validatorNama,
    row.catatan,
    detailText,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedQuery))
}

function validateNilaiForm(form) {
  const jadwalId = Number(form?.idJadwalCoffeeshop ?? 0)
  const nilaiKinerja = Number(form?.nilaiKinerja ?? Number.NaN)
  const ketKinerja = String(form?.ketKinerja ?? '').trim()
  const detailPenilaian = Array.isArray(form?.detailPenilaian) ? form.detailPenilaian : []

  if (!jadwalId) {
    return { error: 'Jadwal siswa wajib dipilih.' }
  }

  if (!Number.isFinite(nilaiKinerja) || nilaiKinerja < 0 || nilaiKinerja > 100) {
    return { error: 'Nilai akhir harus berupa angka antara 0 sampai 100.' }
  }

  if (detailPenilaian.length === 0) {
    return { error: 'Tambahkan minimal satu detail penilaian.' }
  }

  const normalizedDetails = detailPenilaian.map((detail, index) => {
    const kategori = String(detail?.kategori ?? '').trim()
    const elemenKompetensi = String(detail?.elemenKompetensi ?? '').trim()
    const nilai = Number(detail?.nilai ?? Number.NaN)
    const capaian = String(detail?.capaian ?? '').trim()
    const keterangan = String(detail?.keterangan ?? '').trim()

    if (!kategori) {
      throw new Error(`Kategori pada detail #${index + 1} wajib diisi.`)
    }

    if (!elemenKompetensi) {
      throw new Error(`Elemen kompetensi pada detail #${index + 1} wajib diisi.`)
    }

    if (!Number.isFinite(nilai) || nilai < 0 || nilai > 100) {
      throw new Error(`Nilai pada detail #${index + 1} harus antara 0 sampai 100.`)
    }

    return {
      kategori,
      elemen_kompetensi: elemenKompetensi,
      nilai,
      capaian: capaian || null,
      keterangan: keterangan || null,
    }
  })

  return {
    data: {
      id_jadwal_coffeeshop: jadwalId,
      nilai_kinerja: nilaiKinerja,
      ket_kinerja: ketKinerja || null,
      detail_penilaian: normalizedDetails,
    },
  }
}

function DaftarPenilaianContent({ role, readOnly = false }) {
  const alert = useAlert()
  const navigate = useNavigate()
  const location = useLocation()
  const canManage = !readOnly && role === 'guru_pendamping'
  const isCoordinator = !readOnly && role === 'guru_koordinator'
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingSchedules, setIsLoadingSchedules] = useState(false)
  const [pageError, setPageError] = useState('')
  const [modalError, setModalError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [startDate, setStartDate] = useState(() => formatDateKey(getReferenceDate()))
  const [endDate, setEndDate] = useState(() => formatDateKey(getReferenceDate()))
  const [selectedStatus, setSelectedStatus] = useState('semua')
  const [selectedStudentId, setSelectedStudentId] = useState('semua')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'tanggal',
    direction: 'desc',
  })
  const [scheduleOptions, setScheduleOptions] = useState([])
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)

  const loadRows = useCallback(async (params = {}) => {
    setIsLoading(true)
    setPageError('')

    try {
      const payload = await getNilaiKinerjaListRequest(params)
      let normalizedRows = extractRows(unwrapData(payload)).map(normalizeNilaiRow)

      // Jika role adalah koordinator, tampilkan hanya entri yang sudah berisi penilaian
      if (isCoordinator) {
        normalizedRows = normalizedRows.filter((r) => Boolean(r.hasAssessment))
      }
      setRows(normalizedRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat data penilaian Coffee Shop.')
    } finally {
      setIsLoading(false)
    }
  }, [isCoordinator])

  const loadScheduleOptions = useCallback(async (tanggal = '') => {
    setIsLoadingSchedules(true)

    try {
      const payload = await requestJadwalSiswa(tanggal)
      const options = extractRows(unwrapData(payload))
        .filter((item) => item?.siswa?.id_siswa_tetap)
        .map(normalizeScheduleOption)
      setScheduleOptions(options)
      return options
    } catch (error) {
      setScheduleOptions([])
      throw error
    } finally {
      setIsLoadingSchedules(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      const params = {
        id_siswa_tetap: selectedStudentId !== 'semua' ? Number(selectedStudentId) : undefined,
        tanggal_mulai: selectedStudentId === 'semua' ? startDate || undefined : undefined,
        tanggal_selesai: selectedStudentId === 'semua' ? endDate || undefined : undefined,
      }

      void loadRows(params)
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadRows, startDate, endDate, selectedStudentId])

  const filteredRows = useMemo(
    () => rows.filter((row) => matchesSearch(row, searchQuery, startDate, endDate, selectedStatus, selectedStudentId)),
    [rows, searchQuery, startDate, endDate, selectedStatus, selectedStudentId],
  )

  const studentOptions = useMemo(() => {
    const options = rows.reduce((acc, row) => {
      const siswaId = String(row?.siswaId ?? '')
      const label = String(row?.namaSiswa ?? '')

      if (!siswaId || acc.some((item) => item.value === siswaId)) {
        return acc
      }

      return [...acc, { value: siswaId, label: label || 'Unknown Siswa' }]
    }, [])

    return [{ value: 'semua', label: 'Semua Siswa' }, ...options]
  }, [rows])

  const sortedRows = useMemo(
    () => sortRows(filteredRows, sortConfig),
    [filteredRows, sortConfig],
  )

  const totalRows = sortedRows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedRows = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * perPage
    return sortedRows.slice(startIndex, startIndex + perPage)
  }, [perPage, safeCurrentPage, sortedRows])

  const meta = {
    current_page: safeCurrentPage,
    last_page: totalPages,
    per_page: perPage,
    total: totalRows,
  }

  const resetFormState = () => {
    setIsCreateModalOpen(false)
    setEditingRow(null)
    setModalError('')
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleOpenDetail = (row) => {
    navigate(`/coffeeshop/penilaian/detail/${row.nilaiId}`, {
      state: {
        from: location.pathname,
        row,
      },
    })
  }

  const handleOpenCreate = async () => {
    if (!canManage) {
      return
    }

    setModalError('')
    setIsCreateModalOpen(true)

    try {
      await loadScheduleOptions(startDate || formatDateKey(getReferenceDate()))
    } catch (error) {
      setModalError(error?.message || 'Gagal memuat daftar jadwal siswa.')
    }
  }

  const handleOpenEdit = async (row) => {
    const canEditRole = canManage || isCoordinator

    if (!canEditRole || !row?.nilaiId) {
      return
    }

    setModalError('')

    try {
      setEditingRow(row)
      await loadScheduleOptions(row.tanggal || startDate || formatDateKey(getReferenceDate()))
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat data penilaian.')
    }
  }

  const handleCreateNilai = async (form) => {
    let validationResult

    try {
      validationResult = validateNilaiForm(form)
    } catch (error) {
      setModalError(error?.message || 'Data penilaian belum valid.')
      return
    }

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createNilaiKinerjaRequest(validationResult.data)
      await loadRows()
      resetFormState()
      setCurrentPage(1)
      alert.success(result?.message || 'Penilaian berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan penilaian.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateNilai = async (form) => {
    if (!editingRow?.nilaiId) {
      setModalError('Data penilaian yang akan diedit tidak ditemukan.')
      return
    }

    let validationResult

    try {
      validationResult = validateNilaiForm(form)
    } catch (error) {
      setModalError(error?.message || 'Data penilaian belum valid.')
      return
    }

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updateNilaiKinerjaRequest(editingRow.nilaiId, validationResult.data)
      await loadRows()
      setEditingRow(null)
      alert.success(result?.message || 'Penilaian berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui penilaian.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteNilai = async (row) => {
    if (!canManage || !row?.nilaiId) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Penilaian',
      message: `Penilaian untuk "${row.namaSiswa}" pada ${row.tanggalLabel} akan dihapus.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteNilaiKinerjaRequest(row.nilaiId)
      await loadRows()

      if (editingRow?.nilaiId === row.nilaiId) {
        setEditingRow(null)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Penilaian berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus penilaian.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = [
    {
      key: 'row_number',
      label: '#',
      sortable: false,
      align: 'center',
      render: (_, row, rowIndex) => ((safeCurrentPage - 1) * perPage) + rowIndex + 1,
    },
    {
      key: 'namaSiswa',
      label: 'Nama Siswa',
    },
    {
      key: 'kelas',
      label: 'Kelas',
      align: 'center',
    },
    {
      key: 'role',
      label: 'Role',
      align: 'center',
    },
    {
      key: 'tanggal',
      label: 'Tanggal',
      align: 'center',
      render: (_, row) => row.tanggalLabel,
    },
    {
      key: 'nilaiAkhir',
      label: 'Nilai Akhir',
      align: 'center',
      render: (_, row) => <span className="fw-semibold">{row.nilaiAkhirLabel}</span>,
    },
    {
      key: 'statusLabel',
      label: 'Status',
      align: 'center',
      render: (_, row) => <PenilaianStatusBadge isVerified={row.isVerified} />,
    },
    {
      key: 'validatorNama',
      label: 'Validator',
      render: (_, row) => row.validatorNama || '-',
    },
    {
      key: 'actions',
      label: 'Aksi',
      sortable: false,
      align: 'center',
      render: (_, row) => {
        if (readOnly) return '-'
        const actions = [
          {
            label: 'Detail',
            onClick: () => handleOpenDetail(row),
            color: 'var(--brand-primary-500)',
          },
        ]

        if (canManage) {
          // Guru pendamping can edit/delete as before
          actions.push(
            {
              label: 'Edit',
              onClick: () => { void handleOpenEdit(row) },
              color: 'var(--brand-secondary-500)',
            },
            {
              label: 'Hapus',
              onClick: () => { void handleDeleteNilai(row) },
              color: 'var(--error)',
            },
          )
        }

        // Coordinator may verify items that are not yet verified — open verify page
        if (isCoordinator && !row.isVerified) {
          actions.push({
            label: 'Verifikasi',
            onClick: () => {
              navigate(`/coffeeshop/penilaian/verify/${row.nilaiId}`, { state: { from: location.pathname, row } })
            },
            color: 'var(--brand-secondary-500)',
          })
        }

        return <ActionMenu actions={actions} />
      },
    },
  ]

  return (
    <>
      <DataTable
        title={readOnly ? 'Daftar Nilai Coffee Shop' : (canManage ? 'Kelola Penilaian Coffee Shop' : 'Daftar Penilaian Coffee Shop')}
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data penilaian Coffee Shop.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari siswa, kelas, role, atau validator..."
            className="w-100"
          />
        )}
        headerActions={(
          <div className="d-flex flex-wrap align-items-end gap-2 w-100">
            <div>
              <label className="form-label small text-muted mb-1">Tanggal Mulai</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value)
                  setCurrentPage(1)
                }}
              />
            </div>
            <div>
              <label className="form-label small text-muted mb-1">Tanggal Selesai</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={endDate}
                onChange={(event) => {
                  setEndDate(event.target.value)
                  setCurrentPage(1)
                }}
              />
            </div>
             <div>
              <label className="form-label small text-muted mb-1">Siswa</label>
              <select
                className="form-select form-select-sm"
                value={selectedStudentId}
                onChange={(event) => {
                  setSelectedStudentId(event.target.value)
                  setCurrentPage(1)
                }}
              >
                {studentOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label small text-muted mb-1">Status</label>
              <select
                className="form-select form-select-sm"
                value={selectedStatus}
                onChange={(event) => {
                  setSelectedStatus(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="semua">Semua Status</option>
                <option value="pending">Menunggu Verifikasi</option>
                <option value="verified">Diverifikasi</option>
              </select>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-light border"
              disabled={!startDate && !endDate && selectedStatus === 'semua' && !searchQuery}
              onClick={() => {
                setStartDate('')
                setEndDate('')
                setSelectedStatus('semua')
                setSearchInput('')
                setSearchQuery('')
                setCurrentPage(1)
              }}
            >
              Reset
            </button>
            {canManage ? (
              <ButtonAdd
                label="Tambah Penilaian"
                onClick={() => {
                  void handleOpenCreate()
                }}
              />
            ) : null}
          </div>
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
        onSort={(key, direction) => {
          if (key === 'actions' || key === 'row_number' || key === 'statusLabel') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <PenilaianFormModal
        key={isCreateModalOpen ? 'create-penilaian-open' : 'create-penilaian-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Penilaian Coffee Shop"
        submitLabel="Simpan"
        initialData={null}
        scheduleOptions={scheduleOptions}
        errorMessage={modalError}
        isLoadingSchedules={isLoadingSchedules}
        isSubmitting={isSubmitting}
        onClose={resetFormState}
        onSubmit={handleCreateNilai}
      />

      <PenilaianFormModal
        key={editingRow?.nilaiId ?? 'edit-penilaian-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Penilaian Coffee Shop"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        scheduleOptions={scheduleOptions}
        errorMessage={modalError}
        isLoadingSchedules={isLoadingSchedules}
        isSubmitting={isSubmitting}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdateNilai}
      />
    </>
  )
}

function DaftarPenilaianPendamping() {
  const navigate = useNavigate()
  const location = useLocation()
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [startDate, setStartDate] = useState(() => formatDateKey(getReferenceDate()))
  const [endDate, setEndDate] = useState(() => formatDateKey(getReferenceDate()))
  const [selectedStatus, setSelectedStatus] = useState('semua')
  const [selectedStudentId, setSelectedStudentId] = useState('semua')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'tanggal',
    direction: 'desc',
  })

  const studentOptions = useMemo(() => {
    const options = rows.reduce((acc, row) => {
      const siswaId = String(row?.siswaId ?? row?.studentId ?? row?.id_siswa_tetap ?? row?.nilaiId ?? '')
      const label = String(row?.namaSiswa ?? row?.name ?? 'Unknown Siswa')

      if (!siswaId || acc.some((item) => item.value === siswaId)) {
        return acc
      }

      return [...acc, { value: siswaId, label }]
    }, [])

    return [{ value: 'semua', label: 'Semua Siswa' }, ...options]
  }, [rows])

  const loadRows = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const nextRows = await getPendampingHistoryRows()
      setRows(nextRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat daftar penilaian Coffee Shop.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadRows()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadRows])

  const filteredRows = useMemo(() => {
    const normalizedQuery = String(searchQuery ?? '').trim().toLowerCase()
    const normalizedStatus = String(selectedStatus ?? '').trim().toLowerCase()
    const normalizedStudentId = String(selectedStudentId ?? 'semua').trim()

    return rows.filter((row) => {
      if (startDate && String(row?.tanggal ?? '') < startDate) {
        return false
      }

      if (endDate && String(row?.tanggal ?? '') > endDate) {
        return false
      }

      if (normalizedStatus !== 'semua' && String(row?.status ?? '').trim().toLowerCase() !== normalizedStatus) {
        return false
      }

      if (normalizedStudentId !== 'semua') {
        const rowStudentId = String(row?.siswaId ?? row?.studentId ?? row?.id_siswa_tetap ?? row?.nilaiId ?? '')
        if (rowStudentId !== normalizedStudentId) {
          return false
        }
      }

      if (!normalizedQuery) {
        return true
      }

      return [
        row?.namaSiswa,
        row?.kelas,
        row?.role,
        row?.tanggal,
        row?.status,
        row?.nilaiAkhir,
      ].some((value) => String(value ?? '').toLowerCase().includes(normalizedQuery))
    })
  }, [rows, searchQuery, startDate, endDate, selectedStatus, selectedStudentId])

  const sortedRows = useMemo(() => sortRows(filteredRows, sortConfig), [filteredRows, sortConfig])
  const totalRows = sortedRows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginatedRows = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * perPage
    return sortedRows.slice(startIndex, startIndex + perPage)
  }, [perPage, safeCurrentPage, sortedRows])

  const meta = {
    current_page: safeCurrentPage,
    last_page: totalPages,
    per_page: perPage,
    total: totalRows,
  }

  const columns = [
    {
      key: 'row_number',
      label: '#',
      sortable: false,
      align: 'center',
      render: (_, row, rowIndex) => ((safeCurrentPage - 1) * perPage) + rowIndex + 1,
    },
    {
      key: 'tanggal',
      label: 'Tanggal',
      align: 'center',
      render: (_, row) => formatDateLabel(row.tanggal),
    },
    {
      key: 'namaSiswa',
      label: 'Nama Siswa',
    },
    {
      key: 'kelas',
      label: 'Kelas',
    },
    {
      key: 'role',
      label: 'Role',
      align: 'center',
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      sortable: false,
      render: (_, row) => <SubmissionStatusBadge status={row.status} />,
    },
    {
      key: 'nilaiAkhir',
      label: 'Nilai Akhir',
      align: 'center',
      render: (_, row) => <span className="fw-semibold">{formatNumber(row.nilaiAkhir)}</span>,
    },
    {
      key: 'actions',
      label: 'Aksi',
      sortable: false,
      align: 'center',
      render: (_, row) => (
        <ActionMenu
          actions={[
            {
              label: 'Detail',
              onClick: () => {
                navigate(
                  row?.nilaiId
                    ? `/coffeeshop/penilaian/detail/${row.nilaiId}`
                    : '/coffeeshop/penilaian/detail',
                  {
                    state: {
                      from: location.pathname,
                      row,
                    },
                  },
                )
              },
              color: 'var(--brand-primary-500)',
            },
            ...(row.status === 'Draft'
              ? [
                {
                  label: 'Edit',
                  onClick: () => {
                    navigate('/coffeeshop/penilaian/detail?mode=edit', {
                      state: {
                        from: location.pathname,
                        row,
                      },
                    })
                  },
                  color: 'var(--brand-secondary-500)',
                },
              ]
              : []),
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <DataTable
        title="Daftar Penilaian Coffee Shop"
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data penilaian Coffee Shop.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={(value) => {
              setSearchQuery(String(value ?? '').trim())
              setCurrentPage(1)
            }}
            placeholder="Cari nama siswa, kelas, atau role..."
            className="w-100"
          />
        )}
        headerActions={(
          <div className="d-flex flex-wrap align-items-end gap-3 w-100">
            <div>
              <label className="form-label small text-muted mb-1">Tanggal Mulai</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value)
                  setCurrentPage(1)
                }}
              />
            </div>
            <div>
              <label className="form-label small text-muted mb-1">Tanggal Selesai</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={endDate}
                onChange={(event) => {
                  setEndDate(event.target.value)
                  setCurrentPage(1)
                }}
              />
            </div>
            <div>
              <label className="form-label small text-muted mb-1">Siswa</label>
              <select
                className="form-select form-select-sm"
                value={selectedStudentId}
                onChange={(event) => {
                  setSelectedStudentId(event.target.value)
                  setCurrentPage(1)
                }}
              >
                {studentOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label small text-muted mb-1">Status</label>
              <select
                className="form-select form-select-sm"
                value={selectedStatus}
                onChange={(event) => {
                  setSelectedStatus(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="semua">Semua Status</option>
                <option value="draft">Draft</option>
                <option value="tersubmit">Tersubmit</option>
              </select>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={() => {
                setStartDate('')
                setEndDate('')
                setSelectedStatus('semua')
                setSelectedStudentId('semua')
                setSearchInput('')
                setSearchQuery('')
                setCurrentPage(1)
              }}
            >
              Reset
            </button>
          </div>
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
        onSort={(key, direction) => {
          if (key === 'actions' || key === 'row_number' || key === 'status') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />
    </>
  )
}

function DaftarPenilaian({ readOnly = false }) {
  const { role } = useCoffeeshopAuth()

  if (!readOnly && role === 'guru_pendamping') {
    return <DaftarPenilaianPendamping />
  }

  return <DaftarPenilaianContent role={role} readOnly={readOnly} />
}

export default DaftarPenilaian
