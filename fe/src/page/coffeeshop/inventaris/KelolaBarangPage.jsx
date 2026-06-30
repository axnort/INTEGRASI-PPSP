import { useCallback, useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import {
  createInventarisRequest,
  deleteInventarisRequest,
  getInventarisListRequest,
  updateInventarisRequest,
} from '../../../api/coffeeshop/inventaris-api.js'
import { useAlert } from '../../../hooks/useAlert.js'
import InventarisDetailModal from './components/InventarisDetailModal.jsx'
import InventarisFormModal from './components/InventarisFormModal.jsx'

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
    return null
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

function toCurrencyNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '').replace(/[^\d-]/g, '')
  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatCurrency(value) {
  const amount = toCurrencyNumber(value)

  if (!Number.isFinite(amount)) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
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

function normalizeStatus(status) {
  const normalizedStatus = String(status ?? '').trim().toLowerCase()

  if (normalizedStatus === 'aktif') {
    return 'aktif'
  }

  if (normalizedStatus === 'nonaktif' || normalizedStatus === 'tidak aktif') {
    return 'nonaktif'
  }

  return 'nonaktif'
}

function normalizeInventarisRow(item, index = 0) {
  const inventarisId = Number(
    item?.id_inventaris_coffeeshop
      ?? item?.inventarisId
      ?? item?.id
      ?? item?.id_inventaris
      ?? 0,
  )
  const hargaBarang = toCurrencyNumber(
    item?.harga_barang_coffeeshop ?? item?.hargaBarangCoffeeshop,
  )
  const jumlahBarang = Number(
    item?.jml_barang_coffeeshop ?? item?.jmlBarangCoffeeshop ?? 0,
  )
  const statusBarang = normalizeStatus(
    item?.status_barang_coffeeshop ?? item?.statusBarangCoffeeshop,
  )

  return {
    id: inventarisId || `inventaris-${index}`,
    inventarisId,
    namaBarangCoffeeshop:
      String(
        item?.nama_barang_coffeeshop
          ?? item?.namaBarangCoffeeshop
          ?? item?.nama_barang
          ?? '-',
      ).trim() || '-',
    tglBeliBarangCoffeeshop: normalizeInputDate(
      item?.tgl_beli_barang_coffeeshop ?? item?.tglBeliBarangCoffeeshop,
    ),
    hargaBarangCoffeeshop: Number.isFinite(hargaBarang) ? hargaBarang : 0,
    hargaBarangDisplay: formatCurrency(hargaBarang),
    jmlBarangCoffeeshop: Number.isFinite(jumlahBarang) ? jumlahBarang : 0,
    statusBarangCoffeeshop: statusBarang,
    statusBarangLabel: statusBarang === 'aktif' ? 'Aktif' : 'Nonaktif',
  }
}

function validateInventarisForm(form) {
  const namaBarang = String(form?.namaBarangCoffeeshop ?? '').trim()
  const tanggalBeli = normalizeInputDate(form?.tglBeliBarangCoffeeshop)
  const statusBarang = normalizeStatus(form?.statusBarangCoffeeshop)
  const hargaBarang = toCurrencyNumber(form?.hargaBarangCoffeeshop)
  const jumlahBarang = Number(form?.jmlBarangCoffeeshop)

  if (!namaBarang) {
    return { error: 'Nama barang wajib diisi.' }
  }

  if (!tanggalBeli) {
    return { error: 'Tanggal beli wajib diisi.' }
  }

  if (!Number.isFinite(hargaBarang) || hargaBarang < 0) {
    return { error: 'Harga barang harus berupa angka 0 atau lebih.' }
  }

  if (!Number.isFinite(jumlahBarang) || jumlahBarang < 1) {
    return { error: 'Jumlah barang minimal 1.' }
  }

  return {
    data: {
      NAMA_BARANG_COFFEESHOP: namaBarang,
      TGL_BELI_BARANG_COFFEESHOP: tanggalBeli,
      HARGA_BARANG_COFFEESHOP: hargaBarang,
      JML_BARANG_COFFEESHOP: jumlahBarang,
      STATUS_BARANG_COFFEESHOP: statusBarang === 'aktif' ? 'Aktif' : 'Nonaktif',
    },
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

function StatusBadge({ status }) {
  const normalizedStatus = normalizeStatus(status)
  const className =
    normalizedStatus === 'aktif'
      ? 'bg-success-subtle text-success'
      : 'bg-secondary-subtle text-secondary'

  return (
    <span className={`badge rounded-pill ${className}`}>
      {normalizedStatus === 'aktif' ? 'Aktif' : 'Nonaktif'}
    </span>
  )
}

function getDetailFields(data) {
  return [
    { label: 'Nama Barang', value: data?.namaBarangCoffeeshop || '-' },
    { label: 'Tanggal Beli', value: formatDateDisplay(data?.tglBeliBarangCoffeeshop) },
    { label: 'Harga Barang', value: formatCurrency(data?.hargaBarangCoffeeshop) },
    { label: 'Jumlah Barang', value: data?.jmlBarangCoffeeshop ?? '-' },
    { label: 'Status', value: data?.statusBarangLabel || '-' },
  ]
}

async function fetchAllInventaris(searchQuery) {
  const firstPayload = await getInventarisListRequest({
    paginate: false,
    perPage: 100,
    search: String(searchQuery ?? '').trim() || undefined,
  })

  const firstRows = extractRows(firstPayload)
  const firstMeta = normalizeMeta(extractMeta(firstPayload))

  if (!firstMeta || firstMeta.last_page <= 1) {
    return firstRows
  }

  const requests = []

  for (let page = 2; page <= firstMeta.last_page; page += 1) {
    requests.push(
      getInventarisListRequest({
        page,
        perPage: firstMeta.per_page,
        search: String(searchQuery ?? '').trim() || undefined,
      }),
    )
  }

  const restPayloads = await Promise.all(requests)
  const mergedRows = [...firstRows]

  restPayloads.forEach((payload) => {
    mergedRows.push(...extractRows(payload))
  })

  return mergedRows
}

function KelolaBarangPage() {
  const alert = useAlert()
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'inventarisId',
    direction: 'asc',
  })
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [detailRow, setDetailRow] = useState(null)
  const [modalError, setModalError] = useState('')

  const loadInventaris = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const payload = await fetchAllInventaris(searchQuery)
      const uniqueRows = Array.from(
        new Map(
          extractRows(unwrapData(payload)).map((item, index) => {
            const normalizedRow = normalizeInventarisRow(item, index)
            return [String(normalizedRow.id), normalizedRow]
          }),
        ).values(),
      )

      setRows(uniqueRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat data inventaris coffeeshop.')
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadInventaris()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadInventaris])

  const sortedRows = useMemo(
    () => sortRows(rows, sortConfig),
    [rows, sortConfig],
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

  const resetModalState = () => {
    setModalError('')
    setEditingRow(null)
    setIsCreateModalOpen(false)
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleCreateInventaris = async (form) => {
    const validationResult = validateInventarisForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createInventarisRequest(validationResult.data)
      await loadInventaris()
      resetModalState()
      alert.success(result?.message || 'Inventaris berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan inventaris.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateInventaris = async (form) => {
    if (!editingRow?.inventarisId) {
      setModalError('Data inventaris yang akan diedit tidak ditemukan.')
      return
    }

    const validationResult = validateInventarisForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updateInventarisRequest(
        editingRow.inventarisId,
        validationResult.data,
      )
      await loadInventaris()
      setEditingRow(null)
      alert.success(result?.message || 'Inventaris berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui inventaris.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteInventaris = async (row) => {
    if (!row?.inventarisId) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Inventaris',
      message: `Inventaris "${row.namaBarangCoffeeshop}" akan dihapus dari Coffee Shop.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteInventarisRequest(row.inventarisId)
      await loadInventaris()

      if (detailRow?.inventarisId === row.inventarisId) {
        setDetailRow(null)
      }

      if (editingRow?.inventarisId === row.inventarisId) {
        setEditingRow(null)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Inventaris berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus inventaris.')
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
      key: 'namaBarangCoffeeshop',
      label: 'Nama Barang',
    },
    {
      key: 'tglBeliBarangCoffeeshop',
      label: 'Tanggal Beli',
      render: (_, row) => formatDateDisplay(row.tglBeliBarangCoffeeshop),
      sortValue: (row) => row.tglBeliBarangCoffeeshop,
    },
    {
      key: 'hargaBarangCoffeeshop',
      label: 'Harga',
      align: 'right',
      render: (_, row) => row.hargaBarangDisplay,
    },
    {
      key: 'jmlBarangCoffeeshop',
      label: 'Jumlah',
      align: 'center',
    },
    {
      key: 'statusBarangCoffeeshop',
      label: 'Status',
      align: 'center',
      render: (_, row) => <StatusBadge status={row.statusBarangCoffeeshop} />,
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
              onClick: () => setDetailRow(row),
              color: 'var(--brand-primary-500)',
            },
            {
              label: 'Edit',
              onClick: () => {
                setEditingRow(row)
                setModalError('')
              },
              color: 'var(--brand-secondary-500)',
            },
            {
              label: 'Hapus',
              onClick: () => handleDeleteInventaris(row),
              color: 'var(--error)',
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <DataTable
        title="Data Inventaris Coffee Shop"
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data inventaris coffeeshop.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari ID atau nama barang..."
            className="w-100"
          />
        )}
        headerActions={(
          <ButtonAdd
            label="Tambah Inventaris"
            onClick={() => {
              setIsCreateModalOpen(true)
              setModalError('')
            }}
          />
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
        onSort={(key, direction) => {
          if (key === 'actions' || key === 'row_number' || key === 'statusBarangCoffeeshop') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <InventarisFormModal
        key={isCreateModalOpen ? 'create-inventaris-open' : 'create-inventaris-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Inventaris Coffee Shop"
        submitLabel="Simpan"
        initialData={null}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={resetModalState}
        onSubmit={handleCreateInventaris}
      />

      <InventarisFormModal
        key={editingRow?.id ?? 'edit-inventaris-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Inventaris Coffee Shop"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdateInventaris}
      />

      <InventarisDetailModal
        isOpen={Boolean(detailRow)}
        fields={getDetailFields(detailRow)}
        onClose={() => setDetailRow(null)}
      />
    </>
  )
}

export default KelolaBarangPage
