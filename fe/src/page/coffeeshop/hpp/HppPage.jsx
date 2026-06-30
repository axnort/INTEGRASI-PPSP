import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { MENU_BASE_PATH } from '../../../api/coffeeshop/api-routes.js'
import { getMenuHppDetailRequest } from '../../../api/coffeeshop/hpp-api.js'
import { getMenuListRequest } from '../../../api/coffeeshop/menu-api.js'
import HppComparisonChart from './components/HppComparisonChart.jsx'
import HppMetricCard from './components/HppMetricCard.jsx'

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

function toCurrencyNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '')
    .replace(/[^\d.,-]/g, '')
    .replace(',', '.')

  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatCurrency(value) {
  const amount = toCurrencyNumber(value)

  if (!Number.isFinite(amount)) {
    return 'Rp0'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDecimal(value) {
  const amount = Number(value)

  if (!Number.isFinite(amount)) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function normalizeMenuRow(item, index = 0) {
  const menuId = Number(
    item?.id_menu_coffeeshop
      ?? item?.menuId
      ?? item?.ID_MENU_COFFEESHOP
      ?? item?.id
      ?? 0,
  )
  const hargaJualMenu = toCurrencyNumber(
    item?.harga_jual_menu
      ?? item?.hargaJualMenu
      ?? item?.HARGA_JUAL_MENU
      ?? 0,
  )
  const hargaPokokMenu = toCurrencyNumber(
    item?.harga_pokok_menu
      ?? item?.hargaPokokMenu
      ?? item?.HARGA_POKOK_MENU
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
    hargaJualMenu: Number.isFinite(hargaJualMenu) ? hargaJualMenu : 0,
    hargaJualMenuDisplay: formatCurrency(hargaJualMenu),
    hargaPokokMenu: Number.isFinite(hargaPokokMenu) ? hargaPokokMenu : 0,
    hargaPokokMenuDisplay: formatCurrency(hargaPokokMenu),
    linkFotoMenu:
      String(
        item?.link_foto_menu
          ?? item?.linkFotoMenu
          ?? item?.LINK_FOTO_MENU
          ?? '',
      ).trim(),
  }
}

function normalizeHppDetailRow(item, index = 0) {
  const recipeId = Number(item?.ID_DT_RESEP ?? item?.id_dt_resep ?? 0)
  const subtotalHpp = toCurrencyNumber(item?.SUBTOTAL_HPP ?? item?.subtotal_hpp ?? 0)
  const hargaBeliBahan = toCurrencyNumber(item?.HARGA_BELI_BAHAN ?? item?.harga_beli_bahan ?? 0)
  const hargaPerSatuanDasar = toCurrencyNumber(item?.HARGA_PER_SATUAN_DASAR ?? item?.harga_per_satuan_dasar ?? 0)
  const kuantitiResep = Number(item?.KUANTITI_BAHAN_RESEP ?? item?.kuantiti_bahan_resep ?? 0)
  const kuantitiStok = Number(item?.KUANTITI_STOK_BAHAN ?? item?.kuantiti_stok_bahan ?? 0)

  return {
    id: recipeId || `hpp-detail-${index}`,
    recipeId,
    namaBahan: String(item?.NAMA_BAHAN ?? item?.nama_bahan ?? '-').trim() || '-',
    kuantitiResep,
    kuantitiResepDisplay: formatDecimal(kuantitiResep),
    satuanResep: String(item?.SATUAN_BAHAN_RESEP ?? item?.satuan_bahan_resep ?? '-').trim() || '-',
    stokBahanDisplay: `${formatDecimal(kuantitiStok)} ${String(item?.SATUAN_BAHAN_BAKU ?? item?.satuan_bahan_baku ?? '').trim()}`.trim(),
    hargaBeliBahan,
    hargaBeliBahanDisplay: formatCurrency(hargaBeliBahan),
    hargaPerSatuanDasar,
    hargaPerSatuanDasarDisplay: formatCurrency(hargaPerSatuanDasar),
    subtotalHpp,
    subtotalHppDisplay: formatCurrency(subtotalHpp),
  }
}

function normalizeHppPayload(payload, selectedMenu) {
  const raw = unwrapData(payload)

  if (!raw || typeof raw !== 'object') {
    return null
  }

  const hppCalculated = toCurrencyNumber(raw.harga_pokok_menu)
  const hppStored = toCurrencyNumber(raw.harga_pokok_menu_tersimpan)
  const deltaHpp = toCurrencyNumber(raw.selisih_hpp)
  const sellingPrice = Number(selectedMenu?.hargaJualMenu ?? 0)
  const profit = sellingPrice - hppCalculated
  const marginPercent = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0
  const notes = Array.isArray(raw.catatan) ? raw.catatan.filter(Boolean) : []

  return {
    menuId: Number(raw.id_menu_coffeeshop ?? selectedMenu?.menuId ?? 0),
    menuName: String(raw.nama_menu_coffeeshop ?? selectedMenu?.namaMenu ?? '-').trim() || '-',
    hppCalculated,
    hppCalculatedDisplay: formatCurrency(hppCalculated),
    hppStored,
    hppStoredDisplay: formatCurrency(hppStored),
    deltaHpp,
    deltaHppDisplay: formatCurrency(deltaHpp),
    sellingPrice,
    sellingPriceDisplay: formatCurrency(sellingPrice),
    profit,
    profitDisplay: formatCurrency(profit),
    marginPercent,
    marginDisplay: `${marginPercent >= 0 ? '+' : ''}${formatDecimal(marginPercent)}%`,
    sourceKey: String(raw.sumber_hpp ?? '').trim().toLowerCase() || 'tersimpan',
    sourceLabel:
      String(raw.sumber_hpp ?? '').trim().toLowerCase() === 'resep'
        ? 'Dihitung dari resep'
        : 'Menggunakan nilai tersimpan',
    notes,
    ingredients: extractRows(raw.detail_bahan).map(normalizeHppDetailRow),
  }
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

function matchesDetailSearch(row, searchText) {
  const normalizedSearch = String(searchText ?? '').trim().toLowerCase()

  if (!normalizedSearch) {
    return true
  }

  return [
    row?.recipeId,
    row?.namaBahan,
    row?.kuantitiResepDisplay,
    row?.satuanResep,
    row?.stokBahanDisplay,
    row?.hargaBeliBahanDisplay,
    row?.subtotalHppDisplay,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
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

function HppPage() {
  const [menus, setMenus] = useState([])
  const [menuError, setMenuError] = useState('')
  const [selectedMenuId, setSelectedMenuId] = useState(null)
  const [menuSearchInput, setMenuSearchInput] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [detailSearchInput, setDetailSearchInput] = useState('')
  const [detailSearchQuery, setDetailSearchQuery] = useState('')
  const [hppDetail, setHppDetail] = useState(null)
  const [hppError, setHppError] = useState('')
  const [isLoadingMenus, setIsLoadingMenus] = useState(true)
  const [isLoadingHpp, setIsLoadingHpp] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'subtotalHpp',
    direction: 'desc',
  })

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

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadMenus()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadMenus])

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

  const loadHppDetail = useCallback(async (menu) => {
    if (!menu?.menuId) {
      setHppDetail(null)
      setHppError('')
      setIsLoadingHpp(false)
      return
    }

    setIsLoadingHpp(true)
    setHppError('')

    try {
      const payload = await getMenuHppDetailRequest(menu.menuId)
      setHppDetail(normalizeHppPayload(payload, menu))
    } catch (error) {
      setHppDetail(null)
      setHppError(error?.message || 'Gagal memuat analisis HPP menu.')
    } finally {
      setIsLoadingHpp(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadHppDetail(selectedMenu)
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadHppDetail, selectedMenu])

  const detailRows = useMemo(
    () => (hppDetail?.ingredients ?? []).filter((row) => matchesDetailSearch(row, detailSearchQuery)),
    [detailSearchQuery, hppDetail?.ingredients],
  )

  const sortedDetailRows = useMemo(
    () => sortRows(detailRows, sortConfig),
    [detailRows, sortConfig],
  )

  const totalRows = sortedDetailRows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedRows = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * perPage
    return sortedDetailRows.slice(startIndex, startIndex + perPage)
  }, [perPage, safeCurrentPage, sortedDetailRows])

  const meta = {
    current_page: safeCurrentPage,
    last_page: totalPages,
    per_page: perPage,
    total: totalRows,
  }

  const metricCards = [
    {
      label: 'HPP Terhitung',
      value: isLoadingHpp ? 'Memuat...' : hppDetail?.hppCalculatedDisplay || 'Rp0',
      helper: 'Nilai hasil kalkulasi berdasarkan resep aktif.',
    },
    {
      label: 'Harga Jual',
      value: selectedMenu?.hargaJualMenuDisplay || 'Rp0',
      helper: 'Harga jual menu yang tersimpan saat ini.',
    },
    {
      label: 'Laba Kotor',
      value: isLoadingHpp ? 'Memuat...' : hppDetail?.profitDisplay || 'Rp0',
      helper: isLoadingHpp ? '' : `Margin ${hppDetail?.marginDisplay || '0%'}`,
      valueClassName: hppDetail && hppDetail.profit < 0 ? 'text-danger' : 'text-success',
    },
    {
      label: 'Sumber HPP',
      value: isLoadingHpp ? 'Memuat...' : hppDetail?.hppStoredDisplay || 'Rp0',
      helper: isLoadingHpp ? '' : `Selisih ${hppDetail?.deltaHppDisplay || 'Rp0'}`,
      badge: isLoadingHpp ? '' : hppDetail?.sourceLabel || '',
      badgeClassName: hppDetail?.sourceKey === 'resep' ? 'text-bg-success' : 'text-bg-warning',
    },
  ]

  const chartBars = [
    {
      key: 'hpp',
      label: 'HPP',
      numericValue: Number(hppDetail?.hppCalculated ?? 0),
      formattedValue: hppDetail?.hppCalculatedDisplay || 'Rp0',
      colorClassName: 'bg-primary-subtle',
    },
    {
      key: 'jual',
      label: 'Jual',
      numericValue: Number(selectedMenu?.hargaJualMenu ?? 0),
      formattedValue: selectedMenu?.hargaJualMenuDisplay || 'Rp0',
      colorClassName: 'bg-primary',
    },
    {
      key: 'laba',
      label: 'Laba',
      numericValue: Math.abs(Number(hppDetail?.profit ?? 0)),
      formattedValue: hppDetail?.profitDisplay || 'Rp0',
      colorClassName: hppDetail && hppDetail.profit < 0 ? 'bg-danger-subtle' : 'bg-success-subtle',
    },
  ]

  const ingredientColumns = [
    {
      key: 'row_number',
      label: '#',
      sortable: false,
      align: 'center',
      render: (_, row, rowIndex) => ((safeCurrentPage - 1) * perPage) + rowIndex + 1,
    },
    {
      key: 'namaBahan',
      label: 'Bahan Baku',
    },
    {
      key: 'kuantitiResep',
      label: 'Kebutuhan Resep',
      align: 'center',
      render: (_, row) => `${row.kuantitiResepDisplay} ${row.satuanResep}`,
    },
    {
      key: 'stokBahanDisplay',
      label: 'Stok Bahan',
      sortable: false,
      align: 'center',
    },
    {
      key: 'hargaBeliBahan',
      label: 'Harga Beli',
      align: 'right',
      render: (_, row) => row.hargaBeliBahanDisplay,
    },
    {
      key: 'hargaPerSatuanDasar',
      label: 'Harga Dasar',
      align: 'right',
      render: (_, row) => row.hargaPerSatuanDasarDisplay,
    },
    {
      key: 'subtotalHpp',
      label: 'Subtotal HPP',
      align: 'right',
      render: (_, row) => row.subtotalHppDisplay,
    },
  ]

  return (
    <div className="d-flex flex-column gap-3">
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
                {isLoadingMenus ? (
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

                  return (
                    <button
                      key={menu.id}
                      type="button"
                      className={`btn text-start border rounded-3 p-2 ${isActive ? 'btn-primary' : 'btn-light'}`}
                      onClick={() => {
                        if (menu.menuId === selectedMenuId) {
                          return
                        }

                        setCurrentPage(1)
                        setDetailSearchInput('')
                        setDetailSearchQuery('')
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
                            Jual: {menu.hargaJualMenuDisplay} • HPP: {menu.hargaPokokMenuDisplay}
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
          <div className="card shadow-sm border-0">
            <div className="card-body d-flex flex-column gap-3">
              <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                <div>
                  <div className="small text-muted fw-semibold text-uppercase">Analisis HPP</div>
                  <h4 className="mb-0 fw-bold text-dark">
                    {selectedMenu ? `Ringkasan ${selectedMenu.namaMenu}` : 'Ringkasan Menu'}
                  </h4>
                </div>
                <span className={`badge ${hppDetail?.sourceKey === 'resep' ? 'text-bg-success' : 'text-bg-warning'}`}>
                  {isLoadingHpp ? 'Memuat sumber...' : hppDetail?.sourceLabel || 'Belum ada data'}
                </span>
              </div>

              <div style={{ maxWidth: '100%', overflowX: 'hidden' }}>
                <HppComparisonChart bars={chartBars} />
              </div>

              {hppError ? (
                <div className="alert alert-danger mb-0 py-2" role="alert">
                  {hppError}
                </div>
              ) : null}
            </div>
          </div>

          <div
            className="d-grid gap-3"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}
          >
            {metricCards.map((card) => (
              <HppMetricCard key={card.label} {...card} />
            ))}
          </div>

          {(hppDetail?.notes?.length ?? 0) > 0 ? (
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <div className="small text-muted fw-semibold text-uppercase mb-2">Catatan Perhitungan</div>
                <ul className="mb-0 ps-3 text-sm text-muted">
                  {hppDetail.notes.map((note, index) => (
                    <li key={`${note}-${index}`}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          <DataTable
            title={selectedMenu ? `Detail HPP: ${selectedMenu.namaMenu}` : 'Detail HPP Menu'}
            columns={ingredientColumns}
            data={paginatedRows}
            loading={isLoadingHpp}
            emptyText={
              hppError
              || (selectedMenuId
                ? 'Belum ada detail bahan untuk menu yang dipilih.'
                : 'Pilih menu terlebih dahulu untuk melihat analisis HPP.')
            }
            searchActions={(
              <SearchInput
                value={detailSearchInput}
                onChange={setDetailSearchInput}
                onSearch={(value) => {
                  setDetailSearchQuery(String(value ?? '').trim())
                  setCurrentPage(1)
                }}
                placeholder="Cari bahan, resep, atau satuan..."
                className="w-100"
              />
            )}
            meta={meta}
            onPageChange={setCurrentPage}
            onPageSizeChange={(nextPerPage) => {
              setPerPage(nextPerPage)
              setCurrentPage(1)
            }}
            onSort={(key, direction) => {
              if (key === 'row_number' || key === 'stokBahanDisplay') {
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
    </div>
  )
}

export default HppPage
