import { useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import {
  createPembelianBahanBakuRequest,
  getPembelianBahanBakuByIdRequest,
  getPembelianBahanBakuListRequest,
  updatePembelianBahanBakuRequest,
} from '../../../api/coffeeshop/pembelian-bahan-baku-api.js'
import { getBahanBakuListRequest } from '../../../api/coffeeshop/bahan-baku-api.js'
import PembelianBahanDetailModal from './components/PembelianBahanDetailModal.jsx'
import PembelianBahanFormModal from './components/PembelianBahanFormModal.jsx'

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

function formatCurrency(value) {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0)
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

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '').replace(/[^\d.,-]/g, '').replace(',', '.')
  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function isValidUrl(value) {
  if (!String(value ?? '').trim()) {
    return true
  }

  try {
    const url = new URL(String(value).trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function normalizeBahanBakuOption(item, index = 0) {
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
  const satuanBahanBaku = String(
    item?.satuan_bahan_baku
      ?? item?.satuanBahanBaku
      ?? item?.SATUAN_BAHAN_BAKU
      ?? '-',
  ).trim() || '-'
  const kuantitiStokBahan = toNumber(
    item?.kuantiti_stok_bahan
      ?? item?.kuantitiStokBahan
      ?? item?.KUANTITI_STOK_BAHAN
      ?? 0,
  )

  return {
    id: bahanBakuId || index + 1,
    value: String(bahanBakuId || ''),
    label: namaBahan,
    namaBahan,
    satuanBahanBaku,
    stokDisplay: `${Number.isFinite(kuantitiStokBahan) ? kuantitiStokBahan : 0} ${satuanBahanBaku}`,
  }
}

function normalizePembelianDetail(item, index = 0) {
  const bahanBaku = item?.bahan_baku ?? {}

  return {
    id: Number(item?.id_dt_pembelian_bahan ?? item?.id ?? index + 1),
    detailId: Number(item?.id_dt_pembelian_bahan ?? item?.id ?? 0),
    bahanBakuId: Number(item?.id_bahan_baku ?? bahanBaku?.id_bahan_baku ?? 0),
    namaBahan: String(bahanBaku?.nama_bahan ?? item?.nama_bahan ?? '-').trim() || '-',
    jumlahPembelian: Number(item?.jumlah_pembelian ?? 0),
    satuanPembelianBahanBaku:
      String(item?.satuan_pembelian_bahan_baku ?? '-').trim() || '-',
    hargaPembelianBahan: Number(item?.harga_pembelian_bahan ?? 0),
    subtotal: Number(item?.jumlah_pembelian ?? 0) * Number(item?.harga_pembelian_bahan ?? 0),
  }
}

function normalizePembelianRow(item, index = 0) {
  const details = Array.isArray(item?.detail_pembelian)
    ? item.detail_pembelian.map((detail, detailIndex) => normalizePembelianDetail(detail, detailIndex))
    : []

  return {
    id: Number(item?.id_tr_pembelian_bahan ?? item?.id ?? index + 1),
    pembelianId: Number(item?.id_tr_pembelian_bahan ?? item?.id ?? 0),
    jadwalId: Number(item?.id_jadwal_coffeeshop ?? 0),
    tanggalPembelian: String(item?.tgl_pembelian_bahan ?? '').trim().slice(0, 10),
    totalPembelian: Number(item?.total_pembelian ?? 0),
    totalPembelianDisplay: formatCurrency(item?.total_pembelian ?? 0),
    linkNotaPembelian: String(item?.link_nota_pembelian ?? '').trim(),
    detailPembelianCount: Number(item?.detail_pembelian_count ?? details.length ?? 0),
    detailPembelian: details,
  }
}

function validatePembelianForm(form) {
  const tanggalPembelian = String(form?.tanggalPembelian ?? '').trim()
  const linkNotaPembelian = String(form?.linkNotaPembelian ?? '').trim()
  const detailPembelian = Array.isArray(form?.detailPembelian) ? form.detailPembelian : []

  if (!tanggalPembelian) {
    return { error: 'Tanggal pembelian wajib diisi.' }
  }

  if (linkNotaPembelian && !isValidUrl(linkNotaPembelian)) {
    return { error: 'Link nota harus berupa URL yang valid.' }
  }

  if (detailPembelian.length === 0) {
    return { error: 'Tambahkan minimal satu detail pembelian.' }
  }

  let totalPembelian = 0

  const normalizedDetails = detailPembelian.map((detail, index) => {
    const bahanBakuId = Number(detail?.bahanBakuId ?? 0)
    const jumlahPembelian = toNumber(detail?.jumlahPembelian)
    const satuanPembelianBahanBaku = String(detail?.satuanPembelianBahanBaku ?? '').trim()
    const hargaPembelianBahan = toNumber(detail?.hargaPembelianBahan)

    if (!bahanBakuId) {
      throw new Error(`Bahan baku pada detail #${index + 1} wajib dipilih.`)
    }

    if (!Number.isFinite(jumlahPembelian) || jumlahPembelian <= 0) {
      throw new Error(`Jumlah pada detail #${index + 1} harus lebih dari 0.`)
    }

    if (!satuanPembelianBahanBaku) {
      throw new Error(`Satuan pada detail #${index + 1} wajib diisi.`)
    }

    if (!Number.isFinite(hargaPembelianBahan) || hargaPembelianBahan < 0) {
      throw new Error(`Harga pada detail #${index + 1} harus berupa angka 0 atau lebih.`)
    }

    totalPembelian += jumlahPembelian * hargaPembelianBahan

    return {
      ...(detail?.id ? { ID_DT_PEMBELIAN_BAHAN: Number(detail.id) } : {}),
      ID_BAHAN_BAKU: bahanBakuId,
      JUMLAH_PEMBELIAN: jumlahPembelian,
      SATUAN_PEMBELIAN_BAHAN_BAKU: satuanPembelianBahanBaku,
      HARGA_PEMBELIAN_BAHAN: hargaPembelianBahan,
    }
  })

  return {
    data: {
      TGL_PEMBELIAN_BAHAN: tanggalPembelian,
      TOTAL_PEMBELIAN: totalPembelian,
      LINK_NOTA_PEMBELIAN: linkNotaPembelian || null,
      DETAIL_PEMBELIAN: normalizedDetails,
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

function PembelianBahanPage({ readOnly = false }) {
  const alert = useAlert()
  const { role } = useCoffeeshopAuth()
  const canManage = !readOnly && role === 'guru_pendamping'
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedBahanBaku, setSelectedBahanBaku] = useState('semua')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'tanggalPembelian',
    direction: 'desc',
  })
  const [detailRow, setDetailRow] = useState(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [ingredientOptions, setIngredientOptions] = useState([])
  const [isLoadingIngredients, setIsLoadingIngredients] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadPembelian = async () => {
      setIsLoading(true)
      setPageError('')

      try {
        const payload = await getPembelianBahanBakuListRequest({
          paginate: false,
          sortBy: 'TGL_PEMBELIAN_BAHAN',
          sortDirection: 'desc',
        })
        if (!mounted) {
          return
        }

        const normalizedRows = extractRows(payload).map((item, index) =>
          normalizePembelianRow(item, index),
        )
        setRows(normalizedRows)
      } catch (error) {
        if (!mounted) {
          return
        }

        setRows([])
        setPageError(error?.message || 'Gagal memuat data pembelian bahan baku.')
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    void loadPembelian()

    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const loadIngredients = async () => {
      setIsLoadingIngredients(true)

      try {
        const payload = await getBahanBakuListRequest('', {
          paginate: false,
        })

        if (!mounted) {
          return
        }

        const options = extractRows(payload).map((item, index) => normalizeBahanBakuOption(item, index))
        setIngredientOptions(options)
      } catch (error) {
        if (!mounted) {
          return
        }

        setIngredientOptions([])
        alert.error(error?.message || 'Gagal memuat daftar bahan baku.')
      } finally {
        if (mounted) {
          setIsLoadingIngredients(false)
        }
      }
    }

    void loadIngredients()

    return () => {
      mounted = false
    }
  }, [alert])

  const bahanBakuFilterOptions = useMemo(() => {
    const uniqueBahan = new Map()
    rows.forEach((row) => {
      row.detailPembelian.forEach((detail) => {
        const id = String(detail.bahanBakuId ?? '')
        if (id && id !== '0' && !uniqueBahan.has(id)) {
          uniqueBahan.set(id, detail.namaBahan)
        }
      })
    })
    const options = [...uniqueBahan.entries()].map(([value, label]) => ({ value, label }))
    return [{ value: 'semua', label: 'Semua Bahan Baku' }, ...options]
  }, [rows])

  const filteredRows = useMemo(() => {
    const keyword = String(searchQuery ?? '').trim().toLowerCase()

    return rows.filter((row) => {
      // Filter by date range
      if (dateFrom || dateTo) {
        const tanggal = String(row.tanggalPembelian).slice(0, 10)
        if (dateFrom && tanggal < dateFrom) return false
        if (dateTo && tanggal > dateTo) return false
      }

      // Filter by bahan baku
      if (selectedBahanBaku !== 'semua') {
        const hasBahan = row.detailPembelian.some(
          (detail) => String(detail.bahanBakuId) === selectedBahanBaku
        )
        if (!hasBahan) return false
      }

      if (!keyword) {
        return true
      }

      const detailSearchText = row.detailPembelian
        .map((detail) => [
          detail.namaBahan,
          detail.jumlahPembelian,
          detail.satuanPembelianBahanBaku,
          detail.hargaPembelianBahan,
          formatCurrency(detail.hargaPembelianBahan),
        ].join(' '))
        .join(' ')

      const searchText = [
        row.pembelianId,
        row.jadwalId,
        row.tanggalPembelian,
        formatDateDisplay(row.tanggalPembelian),
        row.totalPembelian,
        row.totalPembelianDisplay,
        row.linkNotaPembelian,
        row.detailPembelianCount,
        detailSearchText,
      ]
        .join(' ')
        .toLowerCase()

      return searchText.includes(keyword)
    })
  }, [dateFrom, dateTo, rows, searchQuery, selectedBahanBaku])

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

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const resetModalState = () => {
    setIsCreateModalOpen(false)
    setEditingRow(null)
    setModalError('')
  }

  const reloadRows = async () => {
    const payload = await getPembelianBahanBakuListRequest({
      paginate: false,
      sortBy: 'TGL_PEMBELIAN_BAHAN',
      sortDirection: 'desc',
    })

    const normalizedRows = extractRows(payload).map((item, index) =>
      normalizePembelianRow(item, index),
    )

    setRows(normalizedRows)
  }

  const handleOpenDetail = async (row) => {
    if (!row?.pembelianId) {
      return
    }

    setIsDetailLoading(true)

    try {
      const payload = await getPembelianBahanBakuByIdRequest(row.pembelianId)
      setDetailRow(normalizePembelianRow(payload?.data ?? payload))
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat detail pembelian bahan baku.')
    } finally {
      setIsDetailLoading(false)
    }
  }

  const handleOpenEdit = async (row) => {
    if (!row?.pembelianId || !canManage) {
      return
    }

    setModalError('')

    try {
      const payload = await getPembelianBahanBakuByIdRequest(row.pembelianId)
      setEditingRow(normalizePembelianRow(payload?.data ?? payload))
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat data pembelian bahan baku.')
    }
  }

  const handleCreatePembelian = async (form) => {
    let validationResult

    try {
      validationResult = validatePembelianForm(form)
    } catch (error) {
      setModalError(error?.message || 'Data pembelian belum valid.')
      return
    }

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createPembelianBahanBakuRequest(validationResult.data)
      await reloadRows()
      resetModalState()
      setCurrentPage(1)
      alert.success(result?.message || 'Pembelian bahan baku berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan pembelian bahan baku.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdatePembelian = async (form) => {
    if (!editingRow?.pembelianId) {
      setModalError('Data pembelian yang akan diedit tidak ditemukan.')
      return
    }

    let validationResult

    try {
      validationResult = validatePembelianForm(form)
    } catch (error) {
      setModalError(error?.message || 'Data pembelian belum valid.')
      return
    }

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updatePembelianBahanBakuRequest(
        editingRow.pembelianId,
        validationResult.data,
      )
      await reloadRows()
      setEditingRow(null)
      alert.success(result?.message || 'Pembelian bahan baku berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui pembelian bahan baku.')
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
      key: 'tanggalPembelian',
      label: 'Tanggal',
      render: (_, row) => formatDateDisplay(row.tanggalPembelian),
      sortValue: (row) => row.tanggalPembelian,
    },
    {
      key: 'totalPembelian',
      label: 'Total Pembelian',
      align: 'right',
      render: (_, row) => row.totalPembelianDisplay,
    },
    {
      key: 'detailPembelianCount',
      label: 'Jumlah Item',
      align: 'center',
    },
    {
      key: 'linkNotaPembelian',
      label: 'Link Nota',
      render: (_, row) => (
        row.linkNotaPembelian ? (
          <a
            href={row.linkNotaPembelian}
            target="_blank"
            rel="noreferrer"
            className="text-primary text-decoration-underline"
          >
            Buka Nota
          </a>
        ) : (
          <span className="text-muted">-</span>
        )
      ),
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
            ...(canManage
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

  return (
    <>
      <DataTable
        title={canManage ? 'Kelola Pembelian Bahan Baku' : 'Pembelian Bahan Baku Coffee Shop'}
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data pembelian bahan baku.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari tanggal, total, atau bahan..."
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
            <div>
              <label className="form-label small mb-1">Bahan Baku</label>
              <select
                className="form-select form-select-sm"
                value={selectedBahanBaku}
                onChange={(event) => {
                  setSelectedBahanBaku(event.target.value)
                  setCurrentPage(1)
                }}
              >
                {bahanBakuFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                setDateFrom('')
                setDateTo('')
                setSelectedBahanBaku('semua')
                setCurrentPage(1)
              }}
              disabled={!dateFrom && !dateTo && selectedBahanBaku === 'semua'}
            >
              Reset Filter
            </button>
            {canManage ? (
              <ButtonAdd
                label="Tambah Pembelian"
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
          if (key === 'actions' || key === 'row_number' || key === 'linkNotaPembelian') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <PembelianBahanDetailModal
        isOpen={Boolean(detailRow)}
        data={detailRow}
        isLoading={isDetailLoading}
        onClose={() => setDetailRow(null)}
      />

      <PembelianBahanFormModal
        key={isCreateModalOpen ? 'create-pembelian-open' : 'create-pembelian-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Pembelian Bahan Baku"
        submitLabel="Simpan"
        initialData={null}
        ingredientOptions={ingredientOptions}
        isLoadingIngredients={isLoadingIngredients}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={resetModalState}
        onSubmit={handleCreatePembelian}
      />

      <PembelianBahanFormModal
        key={editingRow?.id ?? 'edit-pembelian-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Pembelian Bahan Baku"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        ingredientOptions={ingredientOptions}
        isLoadingIngredients={isLoadingIngredients}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdatePembelian}
      />
    </>
  )
}

export default PembelianBahanPage
