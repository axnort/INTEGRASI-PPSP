import { useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ui/Button.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import { getBahanBakuListRequest } from '../../../api/coffeeshop/bahan-baku-api.js'
import { adjustPembelianBahanBakuStockRequest } from '../../../api/coffeeshop/pembelian-bahan-baku-api.js'
import PenyesuaianBahanBakuStatusBadge from './components/PenyesuaianBahanBakuStatusBadge.jsx'

const ITEMS_PER_PAGE = 8

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object ?? {}, key)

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

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.')

  if (!normalizedValue) {
    return null
  }

  const numericValue = Number(normalizedValue)
  return Number.isFinite(numericValue) ? numericValue : null
}

function formatDecimal(value) {
  const numericValue = toNumber(value)

  if (numericValue === null) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(numericValue) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numericValue)
}

function formatDifference(value) {
  const numericValue = toNumber(value)

  if (numericValue === null) {
    return '-'
  }

  if (numericValue === 0) {
    return '0'
  }

  return `${numericValue > 0 ? '+' : ''}${formatDecimal(numericValue)}`
}

function formatInputValue(value) {
  const numericValue = toNumber(value)

  if (numericValue === null) {
    return ''
  }

  return String(numericValue)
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
  const isDeleted = Number(
    item?.is_delete
      ?? item?.isDelete
      ?? item?.IS_DELETE
      ?? 0,
  ) === 1

  return {
    id: bahanBakuId || `bahan-baku-${index + 1}`,
    bahanBakuId,
    namaBahan,
    currentStock: kuantitiStokBahan ?? 0,
    satuanBahanBaku,
    isDeleted,
  }
}

function filterRows(rows = [], query = '') {
  const normalizedQuery = String(query ?? '').trim().toLowerCase()

  if (!normalizedQuery) {
    return rows
  }

  return rows.filter((row) =>
    [
      row?.bahanBakuId,
      row?.namaBahan,
      row?.satuanBahanBaku,
      row?.currentStock,
    ].some((value) => String(value ?? '').toLowerCase().includes(normalizedQuery)),
  )
}

function formatTodayLabel() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
}

function PenyesuaianBahanBaku() {
  const alert = useAlert()
  const [rows, setRows] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [draftStocks, setDraftStocks] = useState({})
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pageError, setPageError] = useState('')

  useEffect(() => {
    let isCancelled = false

    async function loadRows() {
      setIsLoading(true)
      setPageError('')

      try {
        const payload = await getBahanBakuListRequest('', { paginate: false })
        const normalizedRows = extractRows(unwrapData(payload))
          .map((item, index) => normalizeBahanBakuRow(item, index))
          .filter((row) => !row.isDeleted)

        if (!isCancelled) {
          setRows(normalizedRows)
        }
      } catch (error) {
        if (!isCancelled) {
          setRows([])
          setPageError(error?.message || 'Gagal memuat data bahan baku.')
          alert.error(error?.message || 'Gagal memuat data bahan baku.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadRows()

    return () => {
      isCancelled = true
    }
  }, [alert])

  const adjustedRows = useMemo(
    () =>
      rows.map((row) => {
        const isTouched = hasOwn(draftStocks, row.id)
        const rawDraftValue = isTouched
          ? draftStocks[row.id]
          : formatInputValue(row.currentStock)
        const trimmedDraftValue = String(rawDraftValue ?? '').trim()
        const nextStock = toNumber(trimmedDraftValue)
        const isValid = trimmedDraftValue !== '' && nextStock !== null && nextStock >= 0
        const isChanged = isValid && nextStock !== row.currentStock

        const status =
          !isTouched
            ? 'untouched'
            : !isValid
              ? 'invalid'
              : isChanged
                ? 'changed'
                : 'reviewed'

        const statusLabel =
          status === 'invalid'
            ? 'Perlu diperbaiki'
            : status === 'changed'
              ? 'Sudah diubah'
              : status === 'reviewed'
                ? 'Sudah dicek'
                : 'Belum diubah'

        return {
          ...row,
          draftValue: rawDraftValue,
          nextStock,
          isTouched,
          isValid,
          isChanged,
          difference: isValid ? nextStock - row.currentStock : null,
          status,
          statusLabel,
        }
      }),
    [draftStocks, rows],
  )

  const filteredRows = useMemo(
    () => filterRows(adjustedRows, searchQuery),
    [adjustedRows, searchQuery],
  )

  const changedRows = useMemo(
    () => adjustedRows.filter((row) => row.isChanged),
    [adjustedRows],
  )

  const hasInvalidInputs = useMemo(
    () => adjustedRows.some((row) => row.status === 'invalid'),
    [adjustedRows],
  )

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE))
  const resolvedCurrentPage = Math.min(currentPage, totalPages)
  const paginatedRows = useMemo(
    () =>
      filteredRows.slice(
        (resolvedCurrentPage - 1) * ITEMS_PER_PAGE,
        resolvedCurrentPage * ITEMS_PER_PAGE,
      ),
    [filteredRows, resolvedCurrentPage],
  )

  const tableMeta = {
    current_page: resolvedCurrentPage,
    last_page: totalPages,
    per_page: ITEMS_PER_PAGE,
    total: filteredRows.length,
  }

  const handleDraftChange = (rowId, value) => {
    setDraftStocks((previousDrafts) => ({
      ...previousDrafts,
      [rowId]: String(value ?? ''),
    }))
  }

  const handleSearch = (value) => {
    setSearchInput(String(value ?? ''))
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleResetDrafts = () => {
    setDraftStocks({})
    setPageError('')
    alert.info('Input penyesuaian dikembalikan ke stok awal.')
  }

  const handleSaveAdjustments = async () => {
    if (hasInvalidInputs) {
      const message = 'Masih ada input sisa stok yang tidak valid.'
      setPageError(message)
      alert.error(message)
      return
    }

    if (!changedRows.length) {
      alert.info('Belum ada penyesuaian stok yang diubah.')
      return
    }

    const isConfirmed = await alert.confirm({
      title: 'Simpan Penyesuaian Stok',
      message: `${changedRows.length} bahan baku akan diperbarui menjadi stok akhir terbaru.`,
      confirmText: 'Simpan',
      confirmClassName: 'btn-primary',
    })

    if (!isConfirmed) {
      return
    }

    setIsSubmitting(true)
    setPageError('')

    try {
      const result = await adjustPembelianBahanBakuStockRequest({
        PENYESUAIAN_STOK: changedRows.map((row) => ({
          ID_BAHAN_BAKU: row.bahanBakuId,
          KUANTITI_STOK_AKHIR: row.nextStock,
        })),
      })

      setRows((previousRows) =>
        previousRows.map((row) => {
          const changedRow = changedRows.find((item) => item.id === row.id)

          if (!changedRow) {
            return row
          }

          return {
            ...row,
            currentStock: changedRow.nextStock ?? row.currentStock,
          }
        }),
      )
      setDraftStocks({})
      alert.success(
        result?.message
          || `Penyesuaian stok berhasil disimpan untuk ${changedRows.length} bahan baku.`,
      )
    } catch (error) {
      const message = error?.message || 'Gagal menyimpan penyesuaian stok.'
      setPageError(message)
      alert.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'row_number',
        label: '#',
        sortable: false,
        align: 'center',
        render: (_, row, rowIndex) => ((resolvedCurrentPage - 1) * ITEMS_PER_PAGE) + rowIndex + 1,
      },
      {
        key: 'namaBahan',
        label: 'Nama Bahan',
        className: 'fw-semibold text-slate-800',
      },
      {
        key: 'currentStock',
        label: 'Stok Saat Ini',
        align: 'center',
        headerClassName: 'text-center',
        render: (_, row) => formatDecimal(row.currentStock),
      },
      {
        key: 'draftValue',
        label: 'Sisa Hari Ini',
        align: 'center',
        headerClassName: 'text-center',
        sortable: false,
        render: (_, row) => (
          <div className="d-flex flex-column align-items-center gap-1">
            <input
              type="text"
              inputMode="decimal"
              value={row.draftValue}
              disabled={isSubmitting}
              onChange={(event) => handleDraftChange(row.id, event.target.value)}
              className={`form-control form-control-sm text-center ${row.status === 'invalid' ? 'is-invalid' : ''}`.trim()}
              style={{ maxWidth: '180px' }}
              aria-label={`Sisa stok untuk ${row.namaBahan}`}
            />
            {row.status === 'invalid' ? (
              <span className="text-danger small fw-medium">Input tidak valid</span>
            ) : null}
          </div>
        ),
      },
      {
        key: 'satuanBahanBaku',
        label: 'Satuan',
        align: 'center',
        headerClassName: 'text-center',
      },
      {
        key: 'difference',
        label: 'Selisih',
        align: 'center',
        headerClassName: 'text-center',
        render: (_, row) => (
          <span
            className={`fw-semibold ${
              row.difference === null
                ? 'text-muted'
                : row.difference < 0
                  ? 'text-danger'
                  : row.difference > 0
                    ? 'text-success'
                    : 'text-secondary'
            }`}
          >
            {formatDifference(row.difference)}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        sortable: false,
        render: (_, row) => (
          <PenyesuaianBahanBakuStatusBadge
            status={row.status}
            label={row.statusLabel}
          />
        ),
      },
    ],
    [isSubmitting, resolvedCurrentPage],
  )

  return (
    <div className="flex min-h-full flex-1 flex-col gap-6 p-8">

      <div>
       
        {pageError ? (
          <div className="mb-4 rounded-[18px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3 text-sm text-[#c24343]">
            {pageError}
          </div>
        ) : null}

        <DataTable
          title="Daftar Penyesuaian Bahan Baku"
          columns={columns}
          data={paginatedRows}
          loading={isLoading}
          emptyText={pageError || 'Belum ada bahan baku yang bisa disesuaikan.'}
          searchActions={(
            <div className="d-flex flex-wrap align-items-center justify-content-end gap-2 w-100">
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onSearch={handleSearch}
                placeholder="Cari bahan baku untuk disesuaikan..."
                className="w-100"
                disabled={isLoading}
              />
            </div>
          )}
          headerActions={(
            <div className="d-flex flex-wrap align-items-center gap-2 w-100 justify-content-left">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSaveAdjustments}
                disabled={isLoading || isSubmitting || changedRows.length === 0}
              >
                <i className="bi bi-floppy me-1"></i>
                {isSubmitting
                  ? 'Menyimpan...'
                  : `Simpan Penyesuaian${changedRows.length ? ` (${changedRows.length})` : ''}`}
              </Button>
               <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleResetDrafts}
                disabled={isSubmitting || Object.keys(draftStocks).length === 0}
                className="btn-light border text-secondary"
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>
                Reset Input
              </Button>
            </div>
          )}
          meta={tableMeta}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  )
}

export default PenyesuaianBahanBaku
