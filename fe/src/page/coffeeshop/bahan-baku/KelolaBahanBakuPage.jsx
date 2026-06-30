import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import {
  createBahanBakuRequest,
  deleteBahanBakuRequest,
  getBahanBakuListRequest,
  importBahanBakuExcelRequest,
  updateBahanBakuRequest,
} from '../../../api/coffeeshop/bahan-baku-api.js'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import BahanBakuDetailModal from './components/BahanBakuDetailModal.jsx'
import BahanBakuFormModal from './components/BahanBakuFormModal.jsx'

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

  if (Array.isArray(payload.data)) {
    return payload.data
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

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '').replace(/[^\d.,-]/g, '').replace(',', '.')
  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatDecimal(value) {
  const numberValue = toNumber(value)

  if (!Number.isFinite(numberValue)) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(numberValue) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numberValue)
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

function normalizeBahanBakuRow(item, index = 0) {
  const bahanBakuId = Number(
    item?.id_bahan_baku
      ?? item?.bahanBakuId
      ?? item?.ID_BAHAN_BAKU
      ?? item?.id
      ?? 0,
  )
  const namaBahan = String(
    item?.nama_bahan
      ?? item?.namaBahan
      ?? item?.NAMA_BAHAN
      ?? '-',
  ).trim() || '-'
  const kuantitiStokBahan = toNumber(
    item?.kuantiti_stok_bahan
      ?? item?.kuantitiStokBahan
      ?? item?.KUANTITI_STOK_BAHAN
      ?? 0,
  )
  const satuanBahanBaku = String(
    item?.satuan_bahan_baku
      ?? item?.satuanBahanBaku
      ?? item?.SATUAN_BAHAN_BAKU
      ?? '-',
  ).trim() || '-'
  const hargaBeli = toNumber(
    item?.harga_beli
      ?? item?.hargaBeli
      ?? item?.HARGA_BELI
      ?? 0,
  )

  return {
    id: bahanBakuId || `bahan-baku-${index}`,
    bahanBakuId,
    namaBahan,
    kuantitiStokBahan: Number.isFinite(kuantitiStokBahan) ? kuantitiStokBahan : 0,
    kuantitiStokBahanDisplay: formatDecimal(kuantitiStokBahan),
    satuanBahanBaku,
    stokDisplay: `${formatDecimal(kuantitiStokBahan)} ${satuanBahanBaku}`,
    hargaBeli: Number.isFinite(hargaBeli) ? hargaBeli : 0,
    hargaBeliDisplay: formatCurrency(hargaBeli),
  }
}

function validateBahanBakuForm(form) {
  const namaBahan = String(form?.namaBahan ?? '').trim()
  const satuanBahanBaku = String(form?.satuanBahanBaku ?? '').trim()
  const kuantitiStokBahan = toNumber(form?.kuantitiStokBahan)
  const hargaBeliRaw = String(form?.hargaBeli ?? '').trim()
  const hargaBeli = hargaBeliRaw === '' ? 0 : toNumber(hargaBeliRaw)

  if (!namaBahan) {
    return { error: 'Nama bahan wajib diisi.' }
  }

  if (!Number.isFinite(kuantitiStokBahan) || kuantitiStokBahan < 0) {
    return { error: 'Kuantiti stok harus berupa angka 0 atau lebih.' }
  }

  if (!satuanBahanBaku) {
    return { error: 'Satuan bahan wajib diisi.' }
  }

  if (!Number.isFinite(hargaBeli) || hargaBeli < 0) {
    return { error: 'Harga beli harus berupa angka 0 atau lebih.' }
  }

  return {
    data: {
      nama_bahan: namaBahan,
      kuantiti_stok_bahan: kuantitiStokBahan,
      satuan_bahan_baku: satuanBahanBaku,
      harga_beli: hargaBeli,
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

function summarizeImportResult(payload) {
  const totalBaris = payload?.data?.total_baris
  const berhasilTambah = payload?.data?.berhasil_tambah
  const berhasilUpdate = payload?.data?.berhasil_update

  const summary = [
    totalBaris !== undefined ? `${totalBaris} baris` : '',
    berhasilTambah !== undefined ? `${berhasilTambah} tambah` : '',
    berhasilUpdate !== undefined ? `${berhasilUpdate} update` : '',
  ]
    .filter(Boolean)
    .join(', ')

  return summary
    ? `${payload?.message || 'Import bahan baku berhasil.'} (${summary})`
    : payload?.message || 'Import bahan baku berhasil.'
}

function summarizeImportError(error) {
  const detailMessages = Object.entries(error?.data?.errors ?? {})
    .flatMap(([key, value]) => {
      if (!Array.isArray(value) || value.length === 0) {
        return []
      }

      return [`${key.replaceAll('_', ' ')}: ${value.join(' ')}`]
    })
    .filter(Boolean)

  const mainMessage = error?.data?.message || error?.message || 'Import bahan baku gagal diproses.'
  const uniqueDetails = detailMessages.filter(msg => {
    const cleanMsg = msg.replace(/^[^:]+:\s*/, '').trim()
    return cleanMsg !== mainMessage.trim() && msg.trim() !== mainMessage.trim()
  })

  if (uniqueDetails.length === 0) {
    return mainMessage
  }

  return `${mainMessage} ${uniqueDetails.slice(0, 2).join(' | ')}`
}

async function fetchAllBahanBaku(searchQuery) {
  const firstPayload = await getBahanBakuListRequest(searchQuery, {
    paginate: false,
    perPage: 100,
  })

  const firstRows = extractRows(firstPayload)
  const firstMeta = normalizeMeta(extractMeta(firstPayload))

  if (!firstMeta || firstMeta.last_page <= 1) {
    return firstRows
  }

  const requests = []

  for (let page = 2; page <= firstMeta.last_page; page += 1) {
    requests.push(getBahanBakuListRequest(searchQuery, {
      page,
      perPage: firstMeta.per_page,
    }))
  }

  const restPayloads = await Promise.all(requests)
  const mergedRows = [...firstRows]

  restPayloads.forEach((payload) => {
    mergedRows.push(...extractRows(payload))
  })

  return mergedRows
}

function KelolaBahanBakuPage({ readOnly = false }) {
  const alert = useAlert()
  const { role } = useCoffeeshopAuth()
  const isReadOnly = readOnly || role !== 'guru_koordinator'
  const importInputRef = useRef(null)
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'bahanBakuId',
    direction: 'asc',
  })
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [detailRow, setDetailRow] = useState(null)
  const [modalError, setModalError] = useState('')

  const loadBahanBaku = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const payload = await fetchAllBahanBaku(searchQuery)
      const uniqueRows = Array.from(
        new Map(
          extractRows(unwrapData(payload)).map((item, index) => {
            const normalizedRow = normalizeBahanBakuRow(item, index)
            return [String(normalizedRow.id), normalizedRow]
          }),
        ).values(),
      )

      setRows(uniqueRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat data bahan baku.')
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadBahanBaku()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadBahanBaku])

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

  const handleCreateBahanBaku = async (form) => {
    const validationResult = validateBahanBakuForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createBahanBakuRequest(validationResult.data)
      await loadBahanBaku()
      resetModalState()
      alert.success(result?.message || 'Bahan baku berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan bahan baku.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateBahanBaku = async (form) => {
    if (!editingRow?.bahanBakuId) {
      setModalError('Data bahan baku yang akan diedit tidak ditemukan.')
      return
    }

    const validationResult = validateBahanBakuForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updateBahanBakuRequest(
        editingRow.bahanBakuId,
        validationResult.data,
      )
      await loadBahanBaku()
      setEditingRow(null)
      alert.success(result?.message || 'Bahan baku berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui bahan baku.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteBahanBaku = async (row) => {
    if (!row?.bahanBakuId) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Bahan Baku',
      message: `Bahan baku "${row.namaBahan}" akan dihapus dari daftar persediaan.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteBahanBakuRequest(row.bahanBakuId)
      await loadBahanBaku()

      if (detailRow?.bahanBakuId === row.bahanBakuId) {
        setDetailRow(null)
      }

      if (editingRow?.bahanBakuId === row.bahanBakuId) {
        setEditingRow(null)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Bahan baku berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus bahan baku.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleImportButtonClick = () => {
    importInputRef.current?.click()
  }

  const handleImportBahanBaku = async (event) => {
    const input = event.target
    const file = input.files?.[0]

    if (!file) {
      return
    }

    setIsImporting(true)

    try {
      const result = await importBahanBakuExcelRequest(file)
      await loadBahanBaku()
      setCurrentPage(1)
      alert.success(summarizeImportResult(result))
    } catch (error) {
      alert.error(summarizeImportError(error))
    } finally {
      input.value = ''
      setIsImporting(false)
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
      key: 'namaBahan',
      label: 'Nama Bahan',
    },
    {
      key: 'kuantitiStokBahan',
      label: 'Kuantiti Stok',
      align: 'right',
      render: (_, row) => row.kuantitiStokBahanDisplay,
    },
    {
      key: 'satuanBahanBaku',
      label: 'Satuan',
      align: 'center',
    },
    {
      key: 'hargaBeli',
      label: 'Harga Beli',
      align: 'right',
      render: (_, row) => row.hargaBeliDisplay,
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
            ...(!isReadOnly
              ? [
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
                  onClick: () => handleDeleteBahanBaku(row),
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
      <input
        ref={importInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="d-none"
        onChange={handleImportBahanBaku}
      />

      <DataTable
        title={isReadOnly ? 'Data Bahan Baku Coffee Shop' : 'Kelola Data Bahan Baku Coffee Shop'}
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data bahan baku Coffee Shop.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari ID atau nama bahan..."
            className="w-100"
          />
        )}
        headerActions={!isReadOnly ? (
          <div className="d-flex flex-wrap gap-2">
            <ButtonAdd
              label="Tambah Bahan Baku"
              onClick={() => {
                setIsCreateModalOpen(true)
                setModalError('')
              }}
            />
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={handleImportButtonClick}
              disabled={isImporting}
            >
              <i className="bi bi-upload me-1"></i>
              {isImporting ? 'Mengimpor...' : 'Import Excel'}
            </button>
          </div>
        ) : null}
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

      {!isReadOnly ? (
        <>
          <BahanBakuFormModal
            key={isCreateModalOpen ? 'create-bahan-baku-open' : 'create-bahan-baku-closed'}
            isOpen={isCreateModalOpen}
            title="Tambah Bahan Baku"
            submitLabel="Simpan"
            initialData={null}
            errorMessage={modalError}
            isSubmitting={isSubmitting}
            onClose={resetModalState}
            onSubmit={handleCreateBahanBaku}
          />

          <BahanBakuFormModal
            key={editingRow?.id ?? 'edit-bahan-baku-closed'}
            isOpen={Boolean(editingRow)}
            title="Edit Bahan Baku"
            submitLabel="Simpan Perubahan"
            initialData={editingRow}
            errorMessage={modalError}
            isSubmitting={isSubmitting}
            onClose={() => {
              setEditingRow(null)
              setModalError('')
            }}
            onSubmit={handleUpdateBahanBaku}
          />
        </>
      ) : null}

      <BahanBakuDetailModal
        isOpen={Boolean(detailRow)}
        data={detailRow}
        onClose={() => setDetailRow(null)}
      />
    </>
  )
}

export default KelolaBahanBakuPage
