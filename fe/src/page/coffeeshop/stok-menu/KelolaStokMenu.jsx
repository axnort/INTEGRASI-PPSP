import { useCallback, useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import { MENU_BASE_PATH } from '../../../api/coffeeshop/api-routes.js'
import { getMenuListRequest } from '../../../api/coffeeshop/menu-api.js'
import {
  createRemainingStockRequest,
  deleteRemainingStockRequest,
  getLatestRemainingStockRowsRequest,
  getRemainingStockRowsRequest,
  updateRemainingStockRequest,
} from '../../../api/coffeeshop/remaining-stock-api.js'
import { useAlert } from '../../../hooks/useAlert.js'
import StokMenuFormModal from './components/StokMenuFormModal.jsx'
import StokMenuMetricCard from './components/StokMenuMetricCard.jsx'

function getJakartaDateValue(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const year = parts.find((part) => part.type === 'year')?.value ?? '0000'
  const month = parts.find((part) => part.type === 'month')?.value ?? '00'
  const day = parts.find((part) => part.type === 'day')?.value ?? '00'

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
    .replace(/[^\d.,-]/g, '')
    .replace(',', '.')

  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatDecimal(value) {
  const amount = toNumber(value)

  if (!Number.isFinite(amount)) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDateLabel(value) {
  if (!value) {
    return '-'
  }

  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)

  if (!year || !month || !day) {
    return String(value)
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

function normalizeMenuRow(item, index = 0) {
  const menuId = Number(
    item?.id_menu_coffeeshop
      ?? item?.menuId
      ?? item?.ID_MENU_COFFEESHOP
      ?? item?.id
      ?? 0,
  )

  return {
    id: menuId || `menu-${index}`,
    menuId,
    namaMenu:
      String(
        item?.nama_menu_coffeeshop
          ?? item?.namaMenu
          ?? item?.NAMA_MENU_COFFEESHOP
          ?? '-',
      ).trim() || '-',
    kategoriMenu:
      String(
        item?.kategori_menu
          ?? item?.kategoriMenu
          ?? item?.KATEGORI_MENU
          ?? '-',
      ).trim() || '-',
    linkFotoMenu:
      String(
        item?.link_foto_menu
          ?? item?.linkFotoMenu
          ?? item?.LINK_FOTO_MENU
          ?? '',
      ).trim(),
  }
}

function normalizeStockRow(item, index = 0) {
  const stockMenuId = Number(
    item?.id_stok_menu
      ?? item?.stockMenuId
      ?? item?.ID_STOK_MENU
      ?? item?.id
      ?? 0,
  )
  const menuId = Number(
    item?.id_menu_coffeeshop
      ?? item?.menuId
      ?? item?.ID_MENU_COFFEESHOP
      ?? item?.menu?.id_menu_coffeeshop
      ?? 0,
  )
  const jumlahStok = Number(
    item?.jml_stok_menu
      ?? item?.jumlahStok
      ?? item?.JML_STOK_MENU
      ?? 0,
  )
  const tanggal = String(
    item?.tgl_stok_menu
      ?? item?.tanggal
      ?? item?.TGL_STOK_MENU
      ?? '',
  ).slice(0, 10)

  return {
    id: stockMenuId || `stok-menu-${index}`,
    stockMenuId,
    menuId,
    tanggal,
    tanggalLabel: formatDateLabel(tanggal),
    jumlahStok: Number.isFinite(jumlahStok) ? jumlahStok : 0,
    jumlahStokDisplay: formatDecimal(jumlahStok),
    menuName:
      String(
        item?.menu?.nama_menu_coffeeshop
          ?? item?.nama_menu
          ?? item?.namaMenu
          ?? '-',
      ).trim() || '-',
    kategoriMenu:
      String(
        item?.menu?.kategori_menu
          ?? item?.kategori_menu
          ?? item?.kategoriMenu
          ?? '-',
      ).trim() || '-',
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

function matchesMenuSearch(row, searchText, categoryFilter) {
  const normalizedSearch = String(searchText ?? '').trim().toLowerCase()
  const normalizedCategory = String(categoryFilter ?? '').trim().toLowerCase()

  if (
    normalizedCategory
    && normalizedCategory !== 'semua'
    && String(row?.kategoriMenu ?? '').trim().toLowerCase() !== normalizedCategory
  ) {
    return false
  }

  if (!normalizedSearch) {
    return true
  }

  return [
    row?.menuId,
    row?.namaMenu,
    row?.kategoriMenu,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
}

function matchesStockSearch(row, searchText, dateFrom, dateTo) {
  const normalizedSearch = String(searchText ?? '').trim().toLowerCase()
  const rowDate = String(row?.tanggal ?? '')

  if (dateFrom && rowDate < dateFrom) {
    return false
  }

  if (dateTo && rowDate > dateTo) {
    return false
  }

  if (!normalizedSearch) {
    return true
  }

  return [
    row?.stockMenuId,
    row?.tanggal,
    row?.tanggalLabel,
    row?.jumlahStokDisplay,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
}

function KelolaStokMenu() {
  const alert = useAlert()
  const todayDateValue = getJakartaDateValue()
  const [menus, setMenus] = useState([])
  const [latestStockMap, setLatestStockMap] = useState({})
  const [stockRows, setStockRows] = useState([])
  const [selectedMenuId, setSelectedMenuId] = useState(null)
  const [menuError, setMenuError] = useState('')
  const [stockError, setStockError] = useState('')
  const [modalError, setModalError] = useState('')
  const [isLoadingMenus, setIsLoadingMenus] = useState(true)
  const [isLoadingLatestStocks, setIsLoadingLatestStocks] = useState(true)
  const [isLoadingStockRows, setIsLoadingStockRows] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [menuSearchInput, setMenuSearchInput] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'tanggal',
    direction: 'desc',
  })
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)

  const loadMenus = useCallback(async () => {
    setIsLoadingMenus(true)
    setMenuError('')

    try {
      const payload = await getMenuListRequest(MENU_BASE_PATH)
      const normalizedRows = extractRows(payload).map(normalizeMenuRow)

      setMenus(normalizedRows)
      setSelectedMenuId((currentSelectedMenuId) => {
        if (!normalizedRows.length) {
          return null
        }

        if (currentSelectedMenuId && normalizedRows.some((row) => row.menuId === currentSelectedMenuId)) {
          return currentSelectedMenuId
        }

        return normalizedRows[0].menuId
      })
    } catch (error) {
      setMenus([])
      setSelectedMenuId(null)
      setMenuError(error?.message || 'Gagal memuat daftar menu Coffee Shop.')
    } finally {
      setIsLoadingMenus(false)
    }
  }, [])

  const loadLatestStocks = useCallback(async () => {
    setIsLoadingLatestStocks(true)

    try {
      const payload = await getLatestRemainingStockRowsRequest({
        paginate: false,
      })
      const normalizedRows = extractRows(payload).map(normalizeStockRow)
      const nextStockMap = normalizedRows.reduce((result, row) => {
        result[row.menuId] = row
        return result
      }, {})

      setLatestStockMap(nextStockMap)
    } catch {
      setLatestStockMap({})
    } finally {
      setIsLoadingLatestStocks(false)
    }
  }, [])

  const loadStockRows = useCallback(async (menuId) => {
    if (!menuId) {
      setStockRows([])
      setStockError('')
      setIsLoadingStockRows(false)
      return
    }

    setIsLoadingStockRows(true)
    setStockError('')

    try {
      const payload = await getRemainingStockRowsRequest({
        menuId,
        paginate: false,
      })
      const normalizedRows = extractRows(payload).map(normalizeStockRow)
      setStockRows(normalizedRows)
    } catch (error) {
      setStockRows([])
      setStockError(error?.message || 'Gagal memuat riwayat stok menu.')
    } finally {
      setIsLoadingStockRows(false)
    }
  }, [])



  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void Promise.all([loadMenus(), loadLatestStocks()])
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadLatestStocks, loadMenus])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadStockRows(selectedMenuId)
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadStockRows, selectedMenuId])



  const categoryOptions = useMemo(() => {
    const categories = Array.from(
      new Set(
        menus
          .map((menu) => String(menu?.kategoriMenu ?? '').trim())
          .filter(Boolean),
      ),
    ).sort((firstCategory, secondCategory) => firstCategory.localeCompare(secondCategory, 'id-ID'))

    return [
      { value: 'Semua', label: 'Semua Kategori' },
      ...categories.map((category) => ({
        value: category,
        label: category,
      })),
    ]
  }, [menus])

  const visibleMenus = useMemo(
    () => menus.filter((row) => matchesMenuSearch(row, menuSearchInput, categoryFilter)),
    [categoryFilter, menuSearchInput, menus],
  )

  useEffect(() => {
    if (!visibleMenus.length) {
      setSelectedMenuId(null)
      return
    }

    setSelectedMenuId((currentSelectedMenuId) =>
      visibleMenus.some((item) => item.menuId === currentSelectedMenuId)
        ? currentSelectedMenuId
        : visibleMenus[0].menuId,
    )
  }, [visibleMenus])

  const selectedMenu = useMemo(
    () => visibleMenus.find((menu) => menu.menuId === selectedMenuId)
      ?? menus.find((menu) => menu.menuId === selectedMenuId)
      ?? null,
    [menus, selectedMenuId, visibleMenus],
  )

  const filteredRows = useMemo(
    () => stockRows.filter((row) => matchesStockSearch(row, searchQuery, dateFrom, dateTo)),
    [dateFrom, dateTo, searchQuery, stockRows],
  )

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

  const latestSnapshot = selectedMenuId ? latestStockMap[selectedMenuId] ?? null : null
  const todayStockRow = useMemo(
    () => stockRows.find((row) => row.tanggal === todayDateValue) ?? null,
    [stockRows, todayDateValue],
  )
  const latestStockRow = useMemo(
    () => sortedRows[0] ?? stockRows[0] ?? latestSnapshot ?? null,
    [latestSnapshot, sortedRows, stockRows],
  )
  const metricCards = [
    {
      label: 'Stok Hari Ini',
      value: todayStockRow?.jumlahStokDisplay || '0',
      helper: todayStockRow ? `Tersimpan untuk ${todayStockRow.tanggalLabel}` : 'Belum ada stok tersimpan untuk hari ini.',
    },
    {
      label: 'Stok Terbaru',
      value: latestStockRow?.jumlahStokDisplay || '0',
      helper: latestStockRow ? `Update terakhir ${latestStockRow.tanggalLabel}` : 'Belum ada riwayat stok menu.',
    },
  ]

  const prepareMenuSelectionChange = () => {
    setCurrentPage(1)
    setSearchInput('')
    setSearchQuery('')
    setDateFrom('')
    setDateTo('')
    setModalError('')
    setEditingRow(null)
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleOpenCreateModal = () => {
    if (!selectedMenuId) {
      alert.error('Pilih menu terlebih dahulu.')
      return
    }

    setEditingRow(null)
    setModalError('')
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (row) => {
    setEditingRow(row)
    setModalError('')
    setIsModalOpen(true)
  }

  const handleSaveStock = async (form) => {
    if (!selectedMenuId) {
      setModalError('Pilih menu terlebih dahulu.')
      return
    }

    const date = String(form?.date ?? '').trim()
    const estimate = Number.parseInt(String(form?.estimate ?? ''), 10)

    if (!date) {
      setModalError('Tanggal stok wajib diisi.')
      return
    }

    if (!Number.isFinite(estimate) || estimate < 0) {
      setModalError('Jumlah stok harus berupa angka 0 atau lebih.')
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const payload = {
        id_menu_coffeeshop: selectedMenuId,
        tgl_stok_menu: date,
        jml_stok_menu: estimate,
      }

      const result = editingRow?.stockMenuId
        ? await updateRemainingStockRequest(editingRow.stockMenuId, payload)
        : await createRemainingStockRequest(payload)

      await Promise.all([
        loadLatestStocks(),
        loadStockRows(selectedMenuId),
      ])
      setIsModalOpen(false)
      setEditingRow(null)
      alert.success(result?.message || 'Stok menu berhasil disimpan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menyimpan stok menu.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteStock = async (row) => {
    if (!row?.stockMenuId) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Stok Menu',
      message: `Data stok tanggal "${row.tanggalLabel}" akan dihapus dari menu "${selectedMenu?.namaMenu || row.menuName}".`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteRemainingStockRequest(row.stockMenuId)
      await Promise.all([
        loadLatestStocks(),
        loadStockRows(selectedMenuId),
      ])

      if (editingRow?.stockMenuId === row.stockMenuId) {
        setEditingRow(null)
        setIsModalOpen(false)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Stok menu berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus stok menu.')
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
      key: 'tanggal',
      label: 'Tanggal',
      align: 'center',
      render: (_, row) => row.tanggalLabel,
    },
    {
      key: 'jumlahStok',
      label: 'Jumlah Stok',
      align: 'right',
      render: (_, row) => row.jumlahStokDisplay,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: false,
      align: 'center',
      render: (_, row) => (
        <span className={`badge ${row.tanggal === todayDateValue ? 'text-bg-success' : 'text-bg-light text-dark'}`}>
          {row.tanggal === todayDateValue ? 'Hari Ini' : 'Tersimpan'}
        </span>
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
              label: 'Edit',
              onClick: () => handleOpenEditModal(row),
              color: 'var(--brand-secondary-500)',
            },
            {
              label: 'Hapus',
              onClick: () => handleDeleteStock(row),
              color: 'var(--error)',
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <div className="d-flex flex-column flex-xl-row align-items-start gap-3">
        <div className="w-100 flex-shrink-0" style={{ maxWidth: '360px' }}>
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h3 className="card-title mb-0 fw-bold">Daftar Menu</h3>
              <span className="badge text-bg-light">
                {menus.length} menu
              </span>
            </div>
            <div className="card-body d-flex flex-column gap-3">
              <SearchInput
                value={menuSearchInput}
                onChange={setMenuSearchInput}
                onSearch={setMenuSearchInput}
                placeholder="Cari menu atau kategori..."
                className="w-100"
              />

              <div className="row g-2">
                <div className="col-12">
                  <label className="form-label small text-muted mb-1">Kategori</label>
                  <select
                    className="form-select form-select-sm"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                  >
                    {categoryOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className="d-flex flex-column gap-2"
                style={{ maxHeight: '620px', overflowY: 'auto' }}
              >
                {isLoadingMenus || isLoadingLatestStocks ? (
                  <div className="text-muted small">Memuat daftar menu...</div>
                ) : menuError ? (
                  <div className="alert alert-danger py-2 mb-0" role="alert">
                    {menuError}
                  </div>
                ) : visibleMenus.length === 0 ? (
                  <div className="border rounded p-3 text-center text-muted small">
                    Menu tidak ditemukan.
                  </div>
                ) : visibleMenus.map((menu) => {
                  const isActive = menu.menuId === selectedMenuId
                  const latestStock = latestStockMap[menu.menuId]

                  return (
                    <button
                      key={menu.id}
                      type="button"
                      className={`btn text-start border rounded-3 p-2 ${isActive ? 'btn-primary' : 'btn-light'}`}
                      onClick={() => {
                        if (menu.menuId === selectedMenuId) {
                          return
                        }

                        prepareMenuSelectionChange()
                        setSelectedMenuId(menu.menuId)
                      }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        {menu.linkFotoMenu ? (
                          <img
                            src={menu.linkFotoMenu}
                            alt={menu.namaMenu}
                            className="rounded border object-fit-cover"
                            style={{ width: '44px', height: '44px', flex: '0 0 44px' }}
                          />
                        ) : (
                          <div
                            className={`d-flex align-items-center justify-content-center rounded border fw-semibold ${
                              isActive ? 'bg-primary-subtle text-primary border-primary-subtle' : 'bg-white text-muted'
                            }`}
                            style={{ width: '44px', height: '44px', flex: '0 0 44px', fontSize: '0.75rem' }}
                          >
                            N/A
                          </div>
                        )}
                        <div className="flex-grow-1" style={{ minWidth: 0 }}>
                          <div className="fw-semibold text-truncate lh-sm" style={{ fontSize: '0.9rem' }} title={menu.namaMenu}>
                            {menu.namaMenu}
                          </div>
                          <div className={`text-truncate lh-sm ${isActive ? 'text-white-50' : 'text-muted'}`} style={{ fontSize: '0.75rem' }}>
                            {menu.kategoriMenu}
                          </div>
                          <div className={`mt-1 text-truncate lh-sm ${isActive ? 'text-white' : 'text-body-secondary'}`} style={{ fontSize: '0.75rem' }}>
                            Stok: {latestStock?.jumlahStokDisplay || '0'} • {latestStock?.tanggalLabel || 'Belum ada data'}
                          </div>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="w-100 flex-grow-1 d-flex flex-column gap-3" style={{ minWidth: 0 }}>
          <div
            className="d-grid gap-3"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}
          >
            {metricCards.map((card) => (
              <StokMenuMetricCard key={card.label} {...card} />
            ))}
          </div>



          <DataTable
            title={selectedMenu ? `Riwayat Stok: ${selectedMenu.namaMenu}` : 'Riwayat Stok Menu'}
            columns={columns}
            data={paginatedRows}
            loading={isLoadingStockRows}
            emptyText={
              stockError
              || (selectedMenuId
                ? 'Belum ada riwayat stok untuk menu yang dipilih.'
                : 'Pilih menu terlebih dahulu untuk melihat riwayat stok.')
            }
            searchActions={(
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onSearch={handleSearch}
                placeholder="Cari tanggal atau jumlah stok..."
                className="w-100"
              />
            )}
            headerActions={(
              <div className="d-flex flex-wrap align-items-end gap-2 w-100">
                <div className="d-flex flex-wrap align-items-end gap-2">
                  <div>
                    <label className="form-label small text-muted mb-1">Dari</label>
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
                    <label className="form-label small text-muted mb-1">Sampai</label>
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
                    className="btn btn-sm btn-light border"
                    disabled={!dateFrom && !dateTo}
                    onClick={() => {
                      setDateFrom('')
                      setDateTo('')
                      setCurrentPage(1)
                    }}
                  >
                    Reset
                  </button>
                </div>
                <div className="ms-auto">
                  <ButtonAdd
                    label="Tambah Stok"
                    onClick={handleOpenCreateModal}
                    className="flex-shrink-0"
                  />
                </div>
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
        </div>
      </div>

      <StokMenuFormModal
        key={editingRow?.stockMenuId ?? (isModalOpen ? `stok-menu-${selectedMenuId || 'none'}` : 'stok-menu-closed')}
        isOpen={isModalOpen}
        title={editingRow ? 'Edit Stok Menu' : 'Tambah Stok Menu'}
        submitLabel={editingRow ? 'Simpan Perubahan' : 'Simpan'}
        selectedMenu={selectedMenu}
        initialData={editingRow ?? { tanggal: todayDateValue, jumlahStok: '' }}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={() => {
          setIsModalOpen(false)
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleSaveStock}
      />
    </>
  )
}

export default KelolaStokMenu
