import { useCallback, useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import FormInput from '../../../components/ui/FormInput.jsx'
import FormSelect from '../../../components/ui/FormSelect.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import {
  getInventarisReferenceListRequest,
} from '../../../api/coffeeshop/inventaris-api.js'
import {
  createLogInventarisRequest,
  getLogInventarisByIdRequest,
  getLogInventarisListRequest,
  updateLogInventarisRequest,
} from '../../../api/coffeeshop/log-inventaris-api.js'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import LogInventarisDetailModal from './components/LogInventarisDetailModal.jsx'
import LogInventarisFormModal from './components/LogInventarisFormModal.jsx'

const KONDISI_OPTIONS = [
  { value: '', label: 'Semua Kondisi' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak', label: 'Rusak' },
  { value: 'Perlu Perbaikan', label: 'Perlu Perbaikan' },
]

const PETUGAS_ROLES = ['kasir', 'waiter', 'kitchen', 'barista']

function getTodayDateValue() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function unwrapData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

function extractRows(payload) {
  if (Array.isArray(payload)) {
    if (payload.length === 2 && Array.isArray(payload[0])) {
      return payload[0]
    }

    return payload
  }

  if (!payload || typeof payload !== 'object') {
    return []
  }

  if (Array.isArray(payload.rows)) {
    return payload.rows
  }

  if (Array.isArray(payload.items)) {
    return payload.items
  }

  if ('data' in payload) {
    return extractRows(payload.data)
  }

  return []
}

function extractMeta(payload) {
  if (Array.isArray(payload)) {
    if (payload.length === 2 && payload[1] && typeof payload[1] === 'object') {
      return payload[1]
    }

    return null
  }

  if (!payload || typeof payload !== 'object') {
    return null
  }

  if (payload.meta && typeof payload.meta === 'object') {
    return payload.meta
  }

  if (payload.pagination && typeof payload.pagination === 'object') {
    return payload.pagination
  }

  if ('data' in payload) {
    return extractMeta(payload.data)
  }

  return null
}

function normalizeMeta(meta) {
  if (!meta || typeof meta !== 'object') {
    return {
      current_page: 1,
      last_page: 1,
      per_page: 10,
      total: 0,
    }
  }

  const currentPage = Number(meta.currentPage ?? meta.current_page ?? 1)
  const lastPage = Number(meta.lastPage ?? meta.last_page ?? 1)
  const perPage = Number(meta.perPage ?? meta.per_page ?? 10)
  const total = Number(meta.total ?? 0)

  return {
    current_page: Number.isFinite(currentPage) ? currentPage : 1,
    last_page: Number.isFinite(lastPage) ? lastPage : 1,
    per_page: Number.isFinite(perPage) ? perPage : 10,
    total: Number.isFinite(total) ? total : 0,
  }
}

function normalizeInputDate(value) {
  const rawValue = String(value ?? '').trim()

  if (!rawValue) {
    return ''
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
    return rawValue
  }

  const parsedDate = new Date(rawValue)

  if (Number.isNaN(parsedDate.getTime())) {
    return rawValue
  }

  const year = parsedDate.getFullYear()
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0')
  const day = String(parsedDate.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDateDisplay(value) {
  const normalizedValue = normalizeInputDate(value)

  if (!normalizedValue) {
    return '-'
  }

  const parsedDate = new Date(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    return normalizedValue
  }

  return parsedDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function normalizeStatusInventaris(status) {
  const normalizedStatus = String(status ?? '').trim().toLowerCase()

  if (normalizedStatus === 'aktif') {
    return 'aktif'
  }

  if (normalizedStatus === 'nonaktif' || normalizedStatus === 'tidak aktif') {
    return 'nonaktif'
  }

  return ''
}

function normalizeInventarisOption(item, index = 0) {
  const inventarisId = Number(
    item?.id_inventaris_coffeeshop
      ?? item?.inventarisId
      ?? item?.id
      ?? 0,
  )

  return {
    id: inventarisId || `inventaris-option-${index}`,
    inventarisId,
    namaBarangCoffeeshop:
      String(
        item?.nama_barang_coffeeshop
          ?? item?.namaBarangCoffeeshop
          ?? item?.nama_barang
          ?? '-',
      ).trim() || '-',
  }
}

function normalizeLogInventarisRow(item, index = 0) {
  const inventarisBarang = item?.inventaris_barang ?? item?.inventarisBarang ?? {}
  const logInventarisId = Number(
    item?.id_log_barang_coffeeshop
      ?? item?.logInventarisId
      ?? item?.id
      ?? 0,
  )
  const inventarisId = Number(
    item?.id_inventaris_coffeeshop
      ?? inventarisBarang?.id_inventaris_coffeeshop
      ?? item?.inventarisId
      ?? 0,
  )
  const kondisiBarang = String(
    item?.kondisi_barang_coffeeshop
      ?? item?.kondisiBarangCoffeeshop
      ?? '-',
  ).trim() || '-'
  const keteranganBarang = String(
    item?.ket_barang_coffeeshop
      ?? item?.ketBarangCoffeeshop
      ?? '',
  ).trim()
  const statusInventaris = normalizeStatusInventaris(
    inventarisBarang?.status_barang_coffeeshop
      ?? item?.status_barang_coffeeshop
      ?? item?.statusBarangCoffeeshop,
  )

  return {
    id: logInventarisId || `log-inventaris-${index}`,
    logInventarisId,
    inventarisId,
    namaBarangCoffeeshop:
      String(
        inventarisBarang?.nama_barang_coffeeshop
          ?? item?.nama_barang_coffeeshop
          ?? item?.namaBarangCoffeeshop
          ?? '-',
      ).trim() || '-',
    tglCekBarangCoffeeshop: normalizeInputDate(
      item?.tgl_cek_barang_coffeeshop ?? item?.tglCekBarangCoffeeshop,
    ),
    tglCekBarangDisplay: formatDateDisplay(
      item?.tgl_cek_barang_coffeeshop ?? item?.tglCekBarangCoffeeshop,
    ),
    kondisiBarangCoffeeshop: kondisiBarang,
    ketBarangCoffeeshop: keteranganBarang || '-',
    statusInventaris,
    statusInventarisLabel:
      statusInventaris === 'aktif'
        ? 'Aktif'
        : statusInventaris === 'nonaktif'
          ? 'Nonaktif'
          : '-',
  }
}

function getDetailFields(data, isLoading = false, detailError = '') {
  if (isLoading) {
    return [
      { label: 'Status', value: 'Memuat detail log inventaris...' },
    ]
  }

  if (detailError) {
    return [
      { label: 'Status', value: detailError },
    ]
  }

  return [
    { label: 'Nama Barang', value: data?.namaBarangCoffeeshop || '-' },
    { label: 'Tanggal Cek', value: data?.tglCekBarangDisplay || '-' },
    { label: 'Kondisi Barang', value: data?.kondisiBarangCoffeeshop || '-' },
    { label: 'Keterangan', value: data?.ketBarangCoffeeshop || '-' },
    { label: 'Status Inventaris', value: data?.statusInventarisLabel || '-' },
  ]
}

function buildCreateModalItems(inventarisItems, existingLogRows = []) {
  const existingMap = new Map()

  existingLogRows.forEach((row) => {
    const inventarisKey = String(row?.inventarisId ?? '')

    if (!inventarisKey || existingMap.has(inventarisKey)) {
      return
    }

    existingMap.set(inventarisKey, row)
  })

  return inventarisItems.map((item) => {
    const existingRow = existingMap.get(String(item.inventarisId))
    const existingKeterangan =
      existingRow?.ketBarangCoffeeshop && existingRow.ketBarangCoffeeshop !== '-'
        ? existingRow.ketBarangCoffeeshop
        : ''

    return {
      ...item,
      existingLogInventarisId: existingRow?.logInventarisId ?? 0,
      initialKondisiBarangCoffeeshop: existingRow?.kondisiBarangCoffeeshop ?? '',
      initialKetBarangCoffeeshop: existingKeterangan,
      kondisiBarangCoffeeshop: existingRow?.kondisiBarangCoffeeshop ?? '',
      ketBarangCoffeeshop: existingKeterangan,
    }
  })
}

function validateCreatePayload(formData) {
  const tanggalCek = normalizeInputDate(formData?.tglCekBarangCoffeeshop)
  const items = Array.isArray(formData?.items) ? formData.items : []

  if (!tanggalCek) {
    return { error: 'Tanggal cek wajib diisi.' }
  }

  if (items.length === 0) {
    return { error: 'Belum ada inventaris aktif yang bisa dicatat.' }
  }

  const createItems = []
  const updateItems = []

  for (const item of items) {
    const inventarisId = Number(item?.inventarisId ?? 0)
    const existingLogInventarisId = Number(item?.existingLogInventarisId ?? 0)
    const kondisiBarang = String(item?.kondisiBarangCoffeeshop ?? '').trim()
    const ketBarang = String(item?.ketBarangCoffeeshop ?? '').trim()
    const initialKondisiBarang = String(item?.initialKondisiBarangCoffeeshop ?? '').trim()
    const initialKeteranganBarang = String(item?.initialKetBarangCoffeeshop ?? '').trim()
    const namaBarang = String(item?.namaBarangCoffeeshop ?? 'Inventaris').trim() || 'Inventaris'

    if (!inventarisId) {
      return { error: `Inventaris "${namaBarang}" tidak valid.` }
    }

    if (ketBarang.length > 100) {
      return { error: `Keterangan untuk "${namaBarang}" maksimal 100 karakter.` }
    }

    if (!kondisiBarang) {
      continue
    }

    const payload = {
      ID_INVENTARIS_COFFEESHOP: inventarisId,
      TGL_CEK_BARANG_COFFEESHOP: tanggalCek,
      KONDISI_BARANG_COFFEESHOP: kondisiBarang,
      KET_BARANG_COFFEESHOP: ketBarang || null,
    }

    if (existingLogInventarisId > 0) {
      if (initialKondisiBarang === kondisiBarang && initialKeteranganBarang === ketBarang) {
        continue
      }

      updateItems.push({
        logInventarisId: existingLogInventarisId,
        body: payload,
      })
      continue
    }

    createItems.push(payload)
  }

  if (createItems.length === 0 && updateItems.length === 0) {
    return { error: 'Belum ada perubahan log inventaris yang bisa disimpan.' }
  }

  return {
    data: {
      createItems,
      updateItems,
    },
  }
}

function validateUpdatePayload(formData) {
  const tanggalCek = normalizeInputDate(formData?.tglCekBarangCoffeeshop)
  const kondisiBarang = String(formData?.kondisiBarangCoffeeshop ?? '').trim()
  const ketBarang = String(formData?.ketBarangCoffeeshop ?? '').trim()

  if (!tanggalCek) {
    return { error: 'Tanggal cek wajib diisi.' }
  }

  if (!kondisiBarang) {
    return { error: 'Kondisi barang wajib diisi.' }
  }

  if (ketBarang.length > 100) {
    return { error: 'Keterangan maksimal 100 karakter.' }
  }

  return {
    data: {
      TGL_CEK_BARANG_COFFEESHOP: tanggalCek,
      KONDISI_BARANG_COFFEESHOP: kondisiBarang,
      KET_BARANG_COFFEESHOP: ketBarang || null,
    },
  }
}

function LogInventarisPage() {
  const alert = useAlert()
  const { role } = useCoffeeshopAuth()
  const normalizedRole = String(role ?? '').trim().toLowerCase()
  const isReadOnly = !PETUGAS_ROLES.includes(normalizedRole)
  const [rows, setRows] = useState([])
  const [inventarisOptions, setInventarisOptions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pageError, setPageError] = useState('')
  const [inventarisError, setInventarisError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTanggal, setSelectedTanggal] = useState(() => getTodayDateValue())
  const [selectedInventarisId, setSelectedInventarisId] = useState('')
  const [selectedKondisi, setSelectedKondisi] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  })
  const [detailRow, setDetailRow] = useState(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isCreateModalLoading, setIsCreateModalLoading] = useState(false)
  const [createModalSeed, setCreateModalSeed] = useState(() => ({
    tglCekBarangCoffeeshop: getTodayDateValue(),
    items: [],
  }))
  const [createModalSeedKey, setCreateModalSeedKey] = useState(0)
  const [editingRow, setEditingRow] = useState(null)
  const [modalError, setModalError] = useState('')

  const loadInventarisOptions = useCallback(async () => {
    setInventarisError('')

    try {
      const payload = await getInventarisReferenceListRequest()
      const optionRows = extractRows(payload).map(normalizeInventarisOption)

      setInventarisOptions(optionRows)
    } catch (error) {
      setInventarisOptions([])
      setInventarisError(error?.message || 'Gagal memuat daftar inventaris aktif.')
    }
  }, [])

  const loadLogInventaris = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const payload = await getLogInventarisListRequest({
        page: currentPage,
        perPage,
        search: String(searchQuery ?? '').trim() || undefined,
        inventarisId: selectedInventarisId || undefined,
        tanggal: selectedTanggal || undefined,
        status: selectedKondisi || undefined,
      })

      const normalizedRows = extractRows(payload).map(normalizeLogInventarisRow)
      const normalizedMeta = normalizeMeta(extractMeta(payload))

      setRows(normalizedRows)
      setMeta(normalizedMeta)
    } catch (error) {
      setRows([])
      setMeta({
        current_page: 1,
        last_page: 1,
        per_page: perPage,
        total: 0,
      })
      setPageError(error?.message || 'Gagal memuat log inventaris.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, perPage, searchQuery, selectedInventarisId, selectedTanggal, selectedKondisi])

  const hydrateCreateModal = useCallback(async (dateValue, openModal = false) => {
    const normalizedDate = normalizeInputDate(dateValue) || getTodayDateValue()

    if (openModal) {
      setIsCreateModalOpen(true)
    }

    setIsCreateModalLoading(true)
    setModalError('')

    try {
      const payload = await getLogInventarisListRequest({
        paginate: false,
        tanggal: normalizedDate,
      })
      const existingRows = extractRows(payload).map(normalizeLogInventarisRow)

      setCreateModalSeed({
        tglCekBarangCoffeeshop: normalizedDate,
        items: buildCreateModalItems(inventarisOptions, existingRows),
      })
      setCreateModalSeedKey((previous) => previous + 1)
    } catch (error) {
      setCreateModalSeed({
        tglCekBarangCoffeeshop: normalizedDate,
        items: buildCreateModalItems(inventarisOptions, []),
      })
      setCreateModalSeedKey((previous) => previous + 1)
      setModalError(error?.message || 'Gagal memuat data log inventaris untuk tanggal ini.')
    } finally {
      setIsCreateModalLoading(false)
    }
  }, [inventarisOptions])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadInventarisOptions()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadInventarisOptions])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadLogInventaris()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadLogInventaris])

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setSearchQuery('')
    setSelectedTanggal(getTodayDateValue())
    setSelectedInventarisId('')
    setSelectedKondisi('')
    setCurrentPage(1)
  }

  const handleViewDetail = async (row) => {
    setDetailRow(row)
    setIsDetailLoading(true)
    setDetailError('')

    try {
      const payload = await getLogInventarisByIdRequest(row.logInventarisId)
      setDetailRow(normalizeLogInventarisRow(unwrapData(payload)))
    } catch (error) {
      setDetailError(error?.message || 'Gagal memuat detail log inventaris.')
      alert.error(error?.message || 'Gagal memuat detail log inventaris.')
    } finally {
      setIsDetailLoading(false)
    }
  }

  const handleOpenEdit = async (row) => {
    if (isReadOnly || !row?.logInventarisId) {
      return
    }

    setModalError('')

    try {
      const payload = await getLogInventarisByIdRequest(row.logInventarisId)
      setEditingRow(normalizeLogInventarisRow(unwrapData(payload)))
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat data log inventaris.')
    }
  }

  const handleCreateLogInventaris = async (formData) => {
    const validationResult = validateCreatePayload(formData)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const { createItems, updateItems } = validationResult.data

      if (createItems.length > 0) {
        await createLogInventarisRequest({ items: createItems })
      }

      if (updateItems.length > 0) {
        await Promise.all(
          updateItems.map((item) => updateLogInventarisRequest(item.logInventarisId, item.body)),
        )
      }

      setIsCreateModalOpen(false)
      const modalDate = normalizeInputDate(formData?.tglCekBarangCoffeeshop) || getTodayDateValue()

      if (selectedTanggal !== modalDate) {
        setSelectedTanggal(modalDate)
        setCurrentPage(1)
      } else if (currentPage !== 1) {
        setCurrentPage(1)
      } else {
        await loadLogInventaris()
      }

      alert.success('Log inventaris berhasil disimpan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menyimpan log inventaris.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateLogInventaris = async (formData) => {
    if (!editingRow?.logInventarisId) {
      setModalError('Data log inventaris yang akan diedit tidak ditemukan.')
      return
    }

    const validationResult = validateUpdatePayload(formData)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updateLogInventarisRequest(
        editingRow.logInventarisId,
        validationResult.data,
      )

      if (detailRow?.logInventarisId === editingRow.logInventarisId) {
        setDetailRow((current) => (
          current
            ? normalizeLogInventarisRow({
              ...current,
              tgl_cek_barang_coffeeshop: validationResult.data.TGL_CEK_BARANG_COFFEESHOP,
              kondisi_barang_coffeeshop: validationResult.data.KONDISI_BARANG_COFFEESHOP,
              ket_barang_coffeeshop: validationResult.data.KET_BARANG_COFFEESHOP,
            })
            : current
        ))
      }

      await loadLogInventaris()
      setEditingRow(null)
      alert.success(result?.message || 'Log inventaris berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui log inventaris.')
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
      render: (_, row, rowIndex) => ((meta.current_page - 1) * meta.per_page) + rowIndex + 1,
    },
    {
      key: 'tglCekBarangCoffeeshop',
      label: 'Tanggal Cek',
      render: (_, row) => row.tglCekBarangDisplay,
      sortValue: (row) => row.tglCekBarangCoffeeshop,
    },
    {
      key: 'namaBarangCoffeeshop',
      label: 'Inventaris',
    },
    {
      key: 'kondisiBarangCoffeeshop',
      label: 'Kondisi',
      align: 'center',
    },
    {
      key: 'ketBarangCoffeeshop',
      label: 'Keterangan',
    },
    {
      key: 'statusInventarisLabel',
      label: 'Status Inventaris',
      align: 'center',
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
                void handleViewDetail(row)
              },
              color: 'var(--brand-primary-500)',
            },
            ...(!isReadOnly
              ? [
                {
                  label: 'Edit',
                  onClick: () => {
                    void handleOpenEdit(row)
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

  const detailFields = useMemo(
    () => getDetailFields(detailRow, isDetailLoading, detailError),
    [detailError, detailRow, isDetailLoading],
  )

  const inventarisSelectOptions = useMemo(
    () => [
      { value: '', label: 'Semua Inventaris' },
      ...inventarisOptions.map((item) => ({
        value: String(item.inventarisId),
        label: item.namaBarangCoffeeshop,
      })),
    ],
    [inventarisOptions],
  )

  return (
    <>
      <DataTable
        title="Log Inventaris Coffee Shop"
        columns={columns}
        data={rows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data log inventaris.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari inventaris, kondisi, atau keterangan..."
            className="w-100"
          />
        )}
        headerActions={(
          <div className="d-flex flex-wrap align-items-end gap-3 w-100">
            <div style={{ minWidth: '180px' }}>
              <FormInput
                label="Tanggal Cek"
                type="date"
                name="tanggal"
                value={selectedTanggal}
                onChange={(event) => {
                  setSelectedTanggal(event.target.value)
                  setCurrentPage(1)
                }}
                wrapperClassName="mb-0"
              />
            </div>
            <div style={{ minWidth: '220px' }}>
              <FormSelect
                label="Inventaris"
                name="inventaris_id"
                value={selectedInventarisId}
                onChange={(event) => {
                  const nextInventarisId = event.target.value

                  setSelectedInventarisId(nextInventarisId)
                  if (nextInventarisId) {
                    setSelectedTanggal('')
                  } else {
                    setSelectedTanggal(getTodayDateValue())
                  }
                  setCurrentPage(1)
                }}
                options={inventarisSelectOptions}
                placeholder={null}
                wrapperClassName="mb-0"
              />
            </div>
            <div style={{ minWidth: '200px' }}>
              <FormSelect
                label="Kondisi"
                name="status"
                value={selectedKondisi}
                onChange={(event) => {
                  setSelectedKondisi(event.target.value)
                  setCurrentPage(1)
                }}
                options={KONDISI_OPTIONS}
                placeholder={null}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="d-flex flex-wrap align-items-end gap-2 ms-auto">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={handleResetFilters}
              >
                Reset Filter
              </button>
              {!isReadOnly ? (
                <ButtonAdd
                  label="Tambah Log"
                  onClick={() => {
                    void hydrateCreateModal(selectedTanggal || getTodayDateValue(), true)
                  }}
                />
              ) : null}
            </div>
          </div>
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
      />

      <LogInventarisFormModal
        key={isCreateModalOpen ? `create-log-open-${createModalSeedKey}` : 'create-log-closed'}
        isOpen={isCreateModalOpen}
        mode="create"
        title="Tambah Log Inventaris"
        submitLabel="Simpan Log Terisi"
        initialData={createModalSeed}
        inventarisOptions={inventarisOptions}
        errorMessage={modalError || inventarisError}
        isSubmitting={isSubmitting}
        isHydrating={isCreateModalLoading}
        onDateChange={(nextDate) => {
          void hydrateCreateModal(nextDate, false)
        }}
        onClose={() => {
          setIsCreateModalOpen(false)
          setModalError('')
        }}
        onSubmit={handleCreateLogInventaris}
      />

      <LogInventarisFormModal
        key={editingRow?.id ?? 'edit-log-closed'}
        isOpen={Boolean(editingRow)}
        mode="edit"
        title="Edit Log Inventaris"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdateLogInventaris}
      />

      <LogInventarisDetailModal
        isOpen={Boolean(detailRow)}
        fields={detailFields}
        onClose={() => {
          setDetailRow(null)
          setDetailError('')
        }}
      />
    </>
  )
}

export default LogInventarisPage
