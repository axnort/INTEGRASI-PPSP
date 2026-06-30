import { useCallback, useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import { MENU_BASE_PATH } from '../../../api/coffeeshop/api-routes.js'
import { getMenuListRequest } from '../../../api/coffeeshop/menu-api.js'
import {
  createPromoRequest,
  deletePromoRequest,
  getPromoListRequest,
  updatePromoRequest,
} from '../../../api/coffeeshop/promo-api.js'
import { useAlert } from '../../../hooks/useAlert.js'
import PromoFormModal from './components/PromoFormModal.jsx'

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

function formatPercent(value) {
  const amount = toNumber(value)

  if (!Number.isFinite(amount)) {
    return '-'
  }

  return `${new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)}%`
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
  const hargaJualMenu = toNumber(
    item?.harga_jual_menu
      ?? item?.hargaJualMenu
      ?? item?.HARGA_JUAL_MENU
      ?? 0,
  )

  return {
    id: menuId || `menu-${index}`,
    menuId,
    namaMenu: String(
      item?.nama_menu_coffeeshop
        ?? item?.namaMenu
        ?? item?.NAMA_MENU_COFFEESHOP
        ?? '-',
    ).trim() || '-',
    kategoriMenu: String(
      item?.kategori_menu
        ?? item?.kategoriMenu
        ?? item?.KATEGORI_MENU
        ?? 'Tanpa Kategori',
    ).trim() || 'Tanpa Kategori',
    linkFotoMenu: String(
      item?.link_foto_menu
        ?? item?.linkFotoMenu
        ?? item?.LINK_FOTO_MENU
        ?? '',
    ).trim(),
    hargaJualMenu: Number.isFinite(hargaJualMenu) ? hargaJualMenu : 0,
  }
}

function normalizePromoRow(item, index = 0) {
  const itemType = String(
    item?.jenis
      ?? item?.type
      ?? item?.promo_type
      ?? item?.promoType
      ?? (
        item?.persenDiskon !== undefined
        || item?.persen_diskon !== undefined
        || item?.PERSEN_DISKON !== undefined
          ? 'diskon'
          : 'bundling'
      ),
  ).trim().toLowerCase()
  const hargaPromo = toNumber(
    item?.hargaPromo
      ?? item?.harga_promo
      ?? item?.HARGA_PROMO
      ?? 0,
  )
  const hargaNormal = toNumber(
    item?.hargaNormal
      ?? item?.harga_normal
      ?? item?.HARGA_NORMAL
      ?? 0,
  )
  const persenDiskon = toNumber(
    item?.persenDiskon
      ?? item?.persen_diskon
      ?? item?.PERSEN_DISKON
      ?? 0,
  )

  return {
    id: Number(
      item?.id
        ?? item?.promoId
        ?? item?.diskonId
        ?? item?.id_promo
        ?? item?.id_diskon
        ?? item?.ID_PROMO
        ?? item?.ID_DISKON
        ?? 0,
    ) || `promo-${index}`,
    promoType: itemType === 'diskon' ? 'diskon' : 'bundling',
    namaPromo: String(
      item?.namaPromo
        ?? item?.nama_promo
        ?? item?.nama_diskon
        ?? item?.NAMA_PROMO
        ?? item?.NAMA_DISKON
        ?? '-',
    ).trim() || '-',
    hargaPromo: Number.isFinite(hargaPromo) ? hargaPromo : 0,
    hargaNormal: Number.isFinite(hargaNormal) ? hargaNormal : 0,
    persenDiskon: Number.isFinite(persenDiskon) ? persenDiskon : 0,
    status: String(
      item?.status
        ?? item?.status_promo
        ?? item?.status_diskon
        ?? item?.STATUS_PROMO
        ?? item?.STATUS_DISKON
        ?? 'Aktif',
    ).trim() || 'Aktif',
    tanggalMulai: String(
      item?.tanggalMulai
        ?? item?.tanggal_mulai
        ?? item?.tgl_mulai_promo
        ?? item?.tgl_mulai_diskon
        ?? item?.TGL_MULAI_PROMO
        ?? item?.TGL_MULAI_DISKON
        ?? '',
    ).slice(0, 10),
    tanggalSelesai: String(
      item?.tanggalSelesai
        ?? item?.tanggal_selesai
        ?? item?.tgl_selesai_promo
        ?? item?.tgl_selesai_diskon
        ?? item?.TGL_SELESAI_PROMO
        ?? item?.TGL_SELESAI_DISKON
        ?? '',
    ).slice(0, 10),
    foto: String(
      item?.foto
        ?? item?.link_gambar_promo
        ?? item?.LINK_GAMBAR_PROMO
        ?? '',
    ).trim(),
    menuIds: Array.isArray(item?.menuIds)
      ? item.menuIds.map((menuId) => Number(menuId)).filter(Number.isFinite)
      : [],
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

function getStatusBadgeClassName(status) {
  const normalizedStatus = String(status ?? '').trim().toLowerCase()

  if (normalizedStatus === 'aktif') {
    return 'text-bg-success'
  }

  if (normalizedStatus === 'nonaktif') {
    return 'text-bg-secondary'
  }

  return 'text-bg-light text-dark'
}

function summarizeMenuNames(menuIds, menuNameMap, limit = 2) {
  if (!Array.isArray(menuIds) || menuIds.length === 0) {
    return 'Tidak ada menu.'
  }

  const names = menuIds
    .map((menuId) => menuNameMap[String(menuId)] || `Menu #${menuId}`)
    .filter(Boolean)

  if (names.length <= limit) {
    return names.join(', ')
  }

  return `${names.slice(0, limit).join(', ')} +${names.length - limit} menu`
}

function matchesPromoSearch(row, searchText, promoType, menuNameMap) {
  if (row?.promoType !== promoType) {
    return false
  }

  const normalizedSearch = String(searchText ?? '').trim().toLowerCase()

  if (!normalizedSearch) {
    return true
  }

  const menuSummary = summarizeMenuNames(row.menuIds, menuNameMap, row.menuIds.length)

  return [
    row?.id,
    row?.namaPromo,
    row?.status,
    row?.tanggalMulai,
    row?.tanggalSelesai,
    menuSummary,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
}

function PromoManagementPage({ promoType = 'bundling' }) {
  const activePromoType = promoType === 'diskon' ? 'diskon' : 'bundling'
  const isBundlingView = activePromoType === 'bundling'
  const alert = useAlert()
  const [menus, setMenus] = useState([])
  const [promos, setPromos] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'id',
    direction: 'desc',
  })
  const [modalState, setModalState] = useState({
    mode: 'closed',
    row: null,
  })
  const [modalError, setModalError] = useState('')

  const loadPageData = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const [menuPayload, promoPayload] = await Promise.all([
        getMenuListRequest(MENU_BASE_PATH),
        getPromoListRequest(),
      ])

      const normalizedMenus = extractRows(menuPayload).map(normalizeMenuRow)
      const normalizedPromos = extractRows(unwrapData(promoPayload)).map(normalizePromoRow)

      setMenus(normalizedMenus)
      setPromos(normalizedPromos)
    } catch (error) {
      setMenus([])
      setPromos([])
      setPageError(error?.message || 'Gagal memuat data promo dan menu Coffee Shop.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadPageData()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadPageData])

  const menuNameMap = useMemo(
    () => Object.fromEntries(menus.map((menu) => [String(menu.menuId), menu.namaMenu])),
    [menus],
  )

  const filteredRows = useMemo(
    () => promos.filter((row) => matchesPromoSearch(row, searchQuery, activePromoType, menuNameMap)),
    [activePromoType, menuNameMap, promos, searchQuery],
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

  const resetModalState = () => {
    setModalState({
      mode: 'closed',
      row: null,
    })
    setModalError('')
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleSavePromo = async (formData) => {
    setIsSubmitting(true)
    setModalError('')

    try {
      const payload = {
        jenis: activePromoType,
        namaPromo: formData.namaPromo,
        tanggalMulai: formData.tanggalMulai,
        tanggalSelesai: formData.tanggalSelesai,
        status: formData.status,
        ...(activePromoType === 'bundling'
          ? {
              hargaPromo: formData.hargaPromo,
              foto: formData.foto || '',
              menuIds: formData.menuIds,
            }
          : {
              persenDiskon: formData.persenDiskon,
            }),
      }

      const result = modalState.mode === 'edit' && modalState.row?.id
        ? await updatePromoRequest(modalState.row.id, payload, activePromoType)
        : await createPromoRequest(payload, activePromoType)

      await loadPageData()
      resetModalState()
      alert.success(
        result?.message
          || (
            activePromoType === 'bundling'
              ? modalState.mode === 'edit'
                ? 'Promo bundling berhasil diperbarui.'
                : 'Promo bundling berhasil ditambahkan.'
              : modalState.mode === 'edit'
                ? 'Promo diskon berhasil diperbarui.'
                : 'Promo diskon berhasil ditambahkan.'
          ),
      )
    } catch (error) {
      setModalError(error?.message || 'Gagal menyimpan promo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeletePromo = async (row) => {
    const confirmed = await alert.confirm({
      title: row?.promoType === 'bundling' ? 'Hapus Promo Bundling' : 'Hapus Promo Diskon',
      message: `Data "${row?.namaPromo || '-'}" akan dihapus dari daftar promo.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deletePromoRequest(row.id, row.promoType)
      await loadPageData()

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(
        result?.message
          || (row.promoType === 'bundling'
            ? 'Promo bundling berhasil dihapus.'
            : 'Promo diskon berhasil dihapus.'),
      )
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus promo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = isBundlingView
    ? [
        {
          key: 'row_number',
          label: '#',
          sortable: false,
          align: 'center',
          render: (_, row, rowIndex) => ((safeCurrentPage - 1) * perPage) + rowIndex + 1,
        },
        {
          key: 'foto',
          label: 'Foto',
          sortable: false,
          align: 'center',
          render: (_, row) => (
            row.foto ? (
              <img
                src={row.foto}
                alt={row.namaPromo}
                className="rounded border object-fit-cover"
                style={{ width: '56px', height: '56px' }}
              />
            ) : (
              <div
                className="d-inline-flex align-items-center justify-content-center rounded border bg-light text-muted fw-semibold"
                style={{ width: '56px', height: '56px', fontSize: '0.75rem' }}
              >
                N/A
              </div>
            )
          ),
        },
        {
          key: 'namaPromo',
          label: 'Nama Promo',
        },
        {
          key: 'menuIds',
          label: 'Isi Bundling',
          sortable: false,
          render: (_, row) => (
            <div>
              <div className="fw-medium">{summarizeMenuNames(row.menuIds, menuNameMap)}</div>
              <div className="small text-muted">
                {row.menuIds.length} menu dipilih
              </div>
            </div>
          ),
        },
        {
          key: 'tanggalMulai',
          label: 'Periode',
          render: (_, row) => (
            <div>
              <div>{formatDateLabel(row.tanggalMulai)}</div>
              <div className="small text-muted">s.d. {formatDateLabel(row.tanggalSelesai)}</div>
            </div>
          ),
        },
        {
          key: 'hargaPromo',
          label: 'Harga',
          align: 'right',
          render: (_, row) => (
            <div className="text-end">
              <div className="small text-muted text-decoration-line-through">
                {formatCurrency(row.hargaNormal)}
              </div>
              <div className="fw-semibold text-primary">{formatCurrency(row.hargaPromo)}</div>
            </div>
          ),
        },
        {
          key: 'status',
          label: 'Status',
          align: 'center',
          render: (_, row) => (
            <span className={`badge ${getStatusBadgeClassName(row.status)}`}>
              {row.status}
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
                  label: 'Detail',
                  onClick: () => {
                    setModalState({ mode: 'view', row })
                    setModalError('')
                  },
                  color: 'var(--brand-primary-500)',
                },
                {
                  label: 'Edit',
                  onClick: () => {
                    setModalState({ mode: 'edit', row })
                    setModalError('')
                  },
                  color: 'var(--brand-secondary-500)',
                },
                {
                  label: 'Hapus',
                  onClick: () => handleDeletePromo(row),
                  color: 'var(--error)',
                },
              ]}
            />
          ),
        },
      ]
    : [
        {
          key: 'row_number',
          label: '#',
          sortable: false,
          align: 'center',
          render: (_, row, rowIndex) => ((safeCurrentPage - 1) * perPage) + rowIndex + 1,
        },
        {
          key: 'namaPromo',
          label: 'Nama Diskon',
        },
        {
          key: 'tanggalMulai',
          label: 'Periode',
          render: (_, row) => (
            <div>
              <div>{formatDateLabel(row.tanggalMulai)}</div>
              <div className="small text-muted">s.d. {formatDateLabel(row.tanggalSelesai)}</div>
            </div>
          ),
        },
        {
          key: 'persenDiskon',
          label: 'Diskon',
          align: 'right',
          render: (_, row) => (
            <span className="fw-semibold text-primary">{formatPercent(row.persenDiskon)}</span>
          ),
        },
        {
          key: 'status',
          label: 'Status',
          align: 'center',
          render: (_, row) => (
            <span className={`badge ${getStatusBadgeClassName(row.status)}`}>
              {row.status}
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
                  label: 'Detail',
                  onClick: () => {
                    setModalState({ mode: 'view', row })
                    setModalError('')
                  },
                  color: 'var(--brand-primary-500)',
                },
                {
                  label: 'Edit',
                  onClick: () => {
                    setModalState({ mode: 'edit', row })
                    setModalError('')
                  },
                  color: 'var(--brand-secondary-500)',
                },
                {
                  label: 'Hapus',
                  onClick: () => handleDeletePromo(row),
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
        title={isBundlingView ? 'Kelola Promo Bundling Coffee Shop' : 'Kelola Promo Diskon Coffee Shop'}
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={
          pageError
            || (
              isBundlingView
                ? 'Belum ada promo bundling yang tersimpan.'
                : 'Belum ada promo diskon yang tersimpan.'
            )
        }
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder={
              isBundlingView
                ? 'Cari promo bundling atau isi menu...'
                : 'Cari promo diskon...'
            }
            className="w-100"
          />
        )}
        headerActions={(
          <div>
            <ButtonAdd
              label={isBundlingView ? 'Tambah Promo Bundling' : 'Tambah Promo Diskon'}
              onClick={() => {
                setModalState({ mode: 'create', row: null })
                setModalError('')
              }}
            />
          </div>
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
        onSort={(key, direction) => {
          if (key === 'actions' || key === 'row_number' || key === 'foto' || key === 'menuIds') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <PromoFormModal
        key={`${modalState.mode}-${activePromoType}-${modalState.row?.id ?? 'new'}`}
        isOpen={modalState.mode !== 'closed' && (modalState.mode === 'create' || Boolean(modalState.row))}
        mode={modalState.mode}
        promoType={activePromoType}
        initialData={modalState.row}
        menuOptions={menus}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={resetModalState}
        onSubmit={handleSavePromo}
      />
    </>
  )
}

export default PromoManagementPage
