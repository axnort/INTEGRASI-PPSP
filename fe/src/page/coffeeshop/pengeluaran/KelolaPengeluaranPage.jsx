import { useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import {
  createPengeluaranRequest,
  deletePengeluaranRequest,
  getPengeluaranByIdRequest,
  getPengeluaranListRequest,
  updatePengeluaranRequest,
} from '../../../api/coffeeshop/pengeluaran-api.js'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import PengeluaranDetailModal from './components/PengeluaranDetailModal.jsx'
import PengeluaranFormModal from './components/PengeluaranFormModal.jsx'

function extractRows(payload) {
  if (Array.isArray(payload)) {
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

  if (Array.isArray(payload.data)) {
    return payload.data
  }

  if ('data' in payload) {
    return extractRows(payload.data)
  }

  return []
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

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '').replace(/[^\d.,-]/g, '').replace(',', '.')
  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatCurrency(value) {
  const amount = toNumber(value)

  if (!Number.isFinite(amount)) {
    return 'Rp0'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDateDisplay(value) {
  const rawValue = String(value ?? '').trim()

  if (!rawValue) {
    return '-'
  }

  const parsedDate = new Date(rawValue)

  if (Number.isNaN(parsedDate.getTime())) {
    return rawValue
  }

  return parsedDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function isValidImageUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false
    }

    return /\.(jpg|jpeg|png|webp|gif|bmp|svg|avif)$/i.test(url.pathname)
  } catch {
    return false
  }
}

function getDetailArray(item) {
  if (Array.isArray(item?.detailPengeluaran)) {
    return item.detailPengeluaran
  }

  if (Array.isArray(item?.detail_pengeluaran)) {
    return item.detail_pengeluaran
  }

  if (Array.isArray(item?.DETAIL_PENGELUARAN)) {
    return item.DETAIL_PENGELUARAN
  }

  return []
}

function normalizePengeluaranDetail(detail, index = 0) {
  return {
    id: Number(
      detail?.id
        ?? detail?.detailId
        ?? detail?.ID_DT_PENGELUARAN
        ?? detail?.id_dt_pengeluaran
        ?? index + 1,
    ),
    detailId: Number(
      detail?.detailId
        ?? detail?.id
        ?? detail?.ID_DT_PENGELUARAN
        ?? detail?.id_dt_pengeluaran
        ?? 0,
    ),
    linkNotaPengeluaran: String(
      detail?.linkNotaPengeluaran
        ?? detail?.link_nota_pengeluaran
        ?? detail?.LINK_NOTA_PENGELUARAN
        ?? '',
    ).trim(),
    subtotalPengeluaran: Number(
      detail?.subtotalPengeluaran
        ?? detail?.subtotal_pengeluaran
        ?? detail?.SUBTOTAL_PENGELUARAN
        ?? 0,
    ),
    deskripsiPengeluaran: String(
      detail?.deskripsiPengeluaran
        ?? detail?.deskripsi_pengeluaran
        ?? detail?.DESKRIPSI_PENGELUARAN
        ?? '-',
    ).trim() || '-',
  }
}

function normalizePengeluaranRow(item, index = 0) {
  const details = getDetailArray(item).map((detail, detailIndex) =>
    normalizePengeluaranDetail(detail, detailIndex),
  )

  return {
    id: Number(
      item?.id
        ?? item?.pengeluaranId
        ?? item?.ID_TR_PENGELUARAN
        ?? item?.id_tr_pengeluaran
        ?? index + 1,
    ),
    pengeluaranId: Number(
      item?.pengeluaranId
        ?? item?.id
        ?? item?.ID_TR_PENGELUARAN
        ?? item?.id_tr_pengeluaran
        ?? 0,
    ),
    tanggalPengeluaran: String(
      item?.tanggalPengeluaran
        ?? item?.tglTrPengeluaran
        ?? item?.TGL_TR_PENGELUARAN
        ?? item?.tgl_tr_pengeluaran
        ?? '',
    ).trim(),
    totalPengeluaran: Number(
      item?.totalPengeluaran
        ?? item?.TOTAL_PENGELUARAN
        ?? item?.total_pengeluaran
        ?? 0,
    ),
    totalPengeluaranDisplay: formatCurrency(
      item?.totalPengeluaran
        ?? item?.TOTAL_PENGELUARAN
        ?? item?.total_pengeluaran
        ?? 0,
    ),
    ketPengeluaran: String(
      item?.ketPengeluaran
        ?? item?.KET_PENGELUARAN
        ?? item?.ket_pengeluaran
        ?? '-',
    ).trim() || '-',
    detailPengeluaranCount: Number(
      item?.detailPengeluaranCount
        ?? item?.detail_pengeluaran_count
        ?? item?.detailPengeluaran_count
        ?? details.length
        ?? 0,
    ),
    detailPengeluaran: details,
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

function validatePengeluaranForm(form) {
  const tanggalPengeluaran = String(form?.tanggalPengeluaran ?? '').trim()
  const ketPengeluaran = String(form?.ketPengeluaran ?? '').trim()
  const detailPengeluaran = Array.isArray(form?.detailPengeluaran)
    ? form.detailPengeluaran
    : []

  if (!tanggalPengeluaran) {
    return { error: 'Tanggal pengeluaran wajib diisi.' }
  }

  const hasDetails = detailPengeluaran.length > 0

  const normalizedDetails = detailPengeluaran.map((detail, index) => {
    const deskripsiPengeluaran = String(detail?.deskripsiPengeluaran ?? '').trim()
    const subtotalPengeluaran = toNumber(detail?.subtotalPengeluaran)
    const linkNotaPengeluaran = String(detail?.linkNotaPengeluaran ?? '').trim()

    if (!deskripsiPengeluaran) {
      throw new Error(`Deskripsi pada detail #${index + 1} wajib diisi.`)
    }

    if (!Number.isFinite(subtotalPengeluaran) || subtotalPengeluaran < 0) {
      throw new Error(`Subtotal pada detail #${index + 1} harus berupa angka 0 atau lebih.`)
    }

    if (!linkNotaPengeluaran) {
      throw new Error(`Link nota pada detail #${index + 1} wajib diisi.`)
    }

    if (!isValidImageUrl(linkNotaPengeluaran)) {
      throw new Error(`Link nota pada detail #${index + 1} harus berupa URL gambar yang valid.`)
    }

    return {
      ...(detail?.id ? { id: Number(detail.id) } : {}),
      deskripsiPengeluaran,
      subtotalPengeluaran,
      linkNotaPengeluaran,
    }
  })

  const totalPengeluaran = hasDetails
    ? normalizedDetails.reduce((total, detail) => total + detail.subtotalPengeluaran, 0)
    : toNumber(form?.totalPengeluaran)

  if (!hasDetails && (!Number.isFinite(totalPengeluaran) || totalPengeluaran < 0)) {
    return { error: 'Total pengeluaran harus berupa angka 0 atau lebih.' }
  }

  return {
    data: {
      tanggal: tanggalPengeluaran,
      keterangan: ketPengeluaran || null,
      totalPengeluaran,
      ...(hasDetails ? { detailPengeluaran: normalizedDetails } : {}),
    },
  }
}

function matchesDateRange(value, dateFrom, dateTo) {
  if (!value) {
    return false
  }

  if (!dateFrom && !dateTo) {
    return true
  }

  const normalizedValue = String(value).slice(0, 10)

  if (dateFrom && normalizedValue < dateFrom) {
    return false
  }

  if (dateTo && normalizedValue > dateTo) {
    return false
  }

  return true
}

function KelolaPengeluaranPage({ readOnly = false }) {
  const alert = useAlert()
  const { role } = useCoffeeshopAuth()
  const isReadOnly = readOnly || role !== 'guru_pendamping'
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'tanggalPengeluaran',
    direction: 'desc',
  })
  const [detailRow, setDetailRow] = useState(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadPengeluaran = async () => {
      setIsLoading(true)
      setPageError('')

      try {
        const payload = await getPengeluaranListRequest({
          paginate: false,
          sortBy: 'TGL_TR_PENGELUARAN',
          sortDirection: 'desc',
        })

        if (!mounted) {
          return
        }

        const normalizedRows = extractRows(payload).map((item, index) =>
          normalizePengeluaranRow(item, index),
        )
        setRows(normalizedRows)
      } catch (error) {
        if (!mounted) {
          return
        }

        setRows([])
        setPageError(error?.message || 'Gagal memuat data pengeluaran.')
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    void loadPengeluaran()

    return () => {
      mounted = false
    }
  }, [])

  const filteredRows = useMemo(() => {
    const keyword = String(searchQuery ?? '').trim().toLowerCase()

    return rows.filter((row) => {
      if (!matchesDateRange(row.tanggalPengeluaran, dateFrom, dateTo)) {
        return false
      }

      if (!keyword) {
        return true
      }

      const detailSearchText = row.detailPengeluaran
        .map((detail) => [
          detail.detailId,
          detail.deskripsiPengeluaran,
          detail.linkNotaPengeluaran,
          detail.subtotalPengeluaran,
          formatCurrency(detail.subtotalPengeluaran),
        ].join(' '))
        .join(' ')

      const searchText = [
        row.pengeluaranId,
        row.tanggalPengeluaran,
        formatDateDisplay(row.tanggalPengeluaran),
        row.totalPengeluaran,
        row.totalPengeluaranDisplay,
        row.ketPengeluaran,
        row.detailPengeluaranCount,
        detailSearchText,
      ]
        .join(' ')
        .toLowerCase()

      return searchText.includes(keyword)
    })
  }, [dateFrom, dateTo, rows, searchQuery])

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

  const meta = normalizeMeta({
    current_page: safeCurrentPage,
    last_page: totalPages,
    per_page: perPage,
    total: totalRows,
  })

  const resetModalState = () => {
    setModalError('')
    setEditingRow(null)
    setIsCreateModalOpen(false)
  }

  const reloadRows = async () => {
    const payload = await getPengeluaranListRequest({
      paginate: false,
      sortBy: 'TGL_TR_PENGELUARAN',
      sortDirection: 'desc',
    })
    const normalizedRows = extractRows(payload).map((item, index) =>
      normalizePengeluaranRow(item, index),
    )
    setRows(normalizedRows)
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleOpenDetail = async (row) => {
    if (!row?.pengeluaranId) {
      return
    }

    setIsDetailLoading(true)
    setDetailRow(row)

    try {
      const payload = await getPengeluaranByIdRequest(row.pengeluaranId)
      setDetailRow(normalizePengeluaranRow(payload?.data ?? payload))
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat detail pengeluaran.')
    } finally {
      setIsDetailLoading(false)
    }
  }

  const handleOpenEdit = async (row) => {
    if (!row?.pengeluaranId || isReadOnly) {
      return
    }

    setModalError('')

    try {
      const payload = await getPengeluaranByIdRequest(row.pengeluaranId)
      setEditingRow(normalizePengeluaranRow(payload?.data ?? payload))
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat data pengeluaran.')
    }
  }

  const handleCreatePengeluaran = async (form) => {
    let validationResult

    try {
      validationResult = validatePengeluaranForm(form)
    } catch (error) {
      setModalError(error?.message || 'Data detail pengeluaran belum valid.')
      return
    }

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createPengeluaranRequest(validationResult.data)
      await reloadRows()
      resetModalState()
      setCurrentPage(1)
      alert.success(result?.message || 'Pengeluaran berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan pengeluaran.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdatePengeluaran = async (form) => {
    if (!editingRow?.pengeluaranId) {
      setModalError('Data pengeluaran yang akan diedit tidak ditemukan.')
      return
    }

    let validationResult

    try {
      validationResult = validatePengeluaranForm(form)
    } catch (error) {
      setModalError(error?.message || 'Data detail pengeluaran belum valid.')
      return
    }

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updatePengeluaranRequest(
        editingRow.pengeluaranId,
        validationResult.data,
      )
      await reloadRows()
      setEditingRow(null)
      alert.success(result?.message || 'Pengeluaran berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui pengeluaran.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeletePengeluaran = async (row) => {
    if (!row?.pengeluaranId || isReadOnly) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Pengeluaran',
      message: `Transaksi pengeluaran tanggal ${formatDateDisplay(row.tanggalPengeluaran)} akan dihapus.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deletePengeluaranRequest(row.pengeluaranId)
      await reloadRows()

      if (detailRow?.pengeluaranId === row.pengeluaranId) {
        setDetailRow(null)
      }

      if (editingRow?.pengeluaranId === row.pengeluaranId) {
        setEditingRow(null)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Pengeluaran berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus pengeluaran.')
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
      key: 'tanggalPengeluaran',
      label: 'Tanggal',
      render: (_, row) => formatDateDisplay(row.tanggalPengeluaran),
      sortValue: (row) => row.tanggalPengeluaran,
    },
    {
      key: 'totalPengeluaran',
      label: 'Total Pengeluaran',
      align: 'right',
      render: (_, row) => row.totalPengeluaranDisplay,
    },
    {
      key: 'detailPengeluaranCount',
      label: 'Jumlah Item',
      align: 'center',
    },
    {
      key: 'ketPengeluaran',
      label: 'Keterangan',
      render: (_, row) => row.ketPengeluaran,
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
                void handleOpenDetail(row)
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
                {
                  label: 'Hapus',
                  onClick: () => {
                    void handleDeletePengeluaran(row)
                  },
                  color: 'var(--error)',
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
        title={isReadOnly ? 'Pengeluaran Non Bahan Baku' : 'Kelola Pengeluaran Non Bahan Baku'}
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data pengeluaran non bahan baku.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari tanggal, total, keterangan..."
            className="w-100"
          />
        )}
        headerActions={(
          <div className="d-flex flex-wrap align-items-end gap-2">
            <div>
              <label className="form-label small mb-1">Dari Tanggal</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value)
                  setCurrentPage(1)
                }}
              />
            </div>
            <div>
              <label className="form-label small mb-1">Sampai Tanggal</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={dateTo}
                onChange={(event) => {
                  setDateTo(event.target.value)
                  setCurrentPage(1)
                }}
              />
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                setDateFrom('')
                setDateTo('')
                setCurrentPage(1)
              }}
              disabled={!dateFrom && !dateTo}
            >
              Reset Filter
            </button>
            {!isReadOnly ? (
              <ButtonAdd
                label="Tambah Pengeluaran Non Bahan Baku"
                onClick={() => {
                  setIsCreateModalOpen(true)
                  setModalError('')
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
          if (key === 'actions' || key === 'row_number') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <PengeluaranDetailModal
        isOpen={Boolean(detailRow)}
        data={detailRow}
        isLoading={isDetailLoading}
        onClose={() => setDetailRow(null)}
      />

      <PengeluaranFormModal
        key={isCreateModalOpen ? 'create-pengeluaran-open' : 'create-pengeluaran-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Pengeluaran Non Bahan Baku"
        submitLabel="Simpan"
        initialData={null}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={resetModalState}
        onSubmit={handleCreatePengeluaran}
      />

      <PengeluaranFormModal
        key={editingRow?.id ?? 'edit-pengeluaran-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Pengeluaran Non Bahan Baku"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdatePengeluaran}
      />
    </>
  )
}

export default KelolaPengeluaranPage
