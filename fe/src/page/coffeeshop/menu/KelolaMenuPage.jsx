import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import { MENU_BASE_PATH } from '../../../api/coffeeshop/api-routes.js'
import {
  createMenuRequest,
  deleteMenuRequest,
  getMenuListRequest,
  importMenusExcelRequest,
  updateMenuRequest,
} from '../../../api/coffeeshop/menu-api.js'
import { useAlert } from '../../../hooks/useAlert.js'
import MenuDetailModal from './components/MenuDetailModal.jsx'
import MenuFormModal from './components/MenuFormModal.jsx'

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

  const normalizedValue = String(value ?? '').replace(/[^\d-]/g, '')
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

function isValidUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isValidImageUrl(value) {
  if (!isValidUrl(value)) {
    return false
  }

  try {
    const url = new URL(value)
    return /\.(jpg|jpeg|png|webp|gif|bmp|svg|avif)$/i.test(url.pathname)
  } catch {
    return false
  }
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

function validateMenuForm(form) {
  const namaMenu = String(form?.namaMenu ?? '').trim()
  const kategoriMenu = String(form?.kategoriMenu ?? '').trim()
  const hargaJualMenu = toCurrencyNumber(form?.hargaJualMenu)
  const linkFotoMenu = String(form?.linkFotoMenu ?? '').trim()

  if (!namaMenu) {
    return { error: 'Nama menu wajib diisi.' }
  }

  if (namaMenu.length > 255) {
    return { error: 'Nama menu maksimal 255 karakter.' }
  }

  if (!kategoriMenu) {
    return { error: 'Kategori menu wajib diisi.' }
  }

  if (kategoriMenu.length > 100) {
    return { error: 'Kategori menu maksimal 100 karakter.' }
  }

  if (!Number.isFinite(hargaJualMenu) || hargaJualMenu < 0) {
    return { error: 'Harga jual harus berupa angka 0 atau lebih.' }
  }

  if (!linkFotoMenu) {
    return { error: 'Link foto menu wajib diisi.' }
  }

  if (!isValidImageUrl(linkFotoMenu)) {
    return { error: 'Link foto menu harus berupa URL gambar yang valid.' }
  }

  return {
    data: {
      NAMA_MENU_COFFEESHOP: namaMenu,
      HARGA_JUAL_MENU: hargaJualMenu,
      KATEGORI_MENU: kategoriMenu,
      LINK_FOTO_MENU: linkFotoMenu,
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
    ? `${payload?.message || 'Import menu berhasil.'} (${summary})`
    : payload?.message || 'Import menu berhasil.'
}

function summarizeImportError(error) {
  const detailMessages = Object.entries(error?.data?.errors ?? {})
    .flatMap(([key, value]) => {
      if (!Array.isArray(value) || value.length === 0) {
        return []
      }

      const label = key.startsWith('baris_') ? key.replace('_', ' ') : ''
      const message = value.join(' ')
      return [label ? `${label}: ${message}` : message]
    })
    .filter(Boolean)

  const mainMessage = error?.data?.message || error?.message || 'Gagal import menu dari Excel.'
  const uniqueDetails = detailMessages.filter(msg => {
    const cleanMsg = msg.replace(/^[^:]+:\s*/, '').trim()
    return cleanMsg !== mainMessage.trim() && msg.trim() !== mainMessage.trim()
  })

  if (uniqueDetails.length === 0) {
    return mainMessage
  }

  const preview = uniqueDetails.slice(0, 3).join(' | ')
  const suffix = uniqueDetails.length > 3 ? ' | ...' : ''
  return `${mainMessage} ${preview}${suffix}`
}

function matchesSearch(row, searchQuery) {
  const normalizedQuery = String(searchQuery ?? '').trim().toLowerCase()

  if (!normalizedQuery) {
    return true
  }

  return [
    row?.menuId,
    row?.namaMenu,
    row?.kategoriMenu,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedQuery))
}

function KelolaMenuPage() {
  const alert = useAlert()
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
    key: 'menuId',
    direction: 'asc',
  })
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [detailRow, setDetailRow] = useState(null)
  const [modalError, setModalError] = useState('')

  const loadMenu = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const payload = await getMenuListRequest(MENU_BASE_PATH)
      const uniqueRows = Array.from(
        new Map(
          extractRows(unwrapData(payload)).map((item, index) => {
            const normalizedRow = normalizeMenuRow(item, index)
            return [String(normalizedRow.id), normalizedRow]
          }),
        ).values(),
      )

      setRows(uniqueRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat data menu Coffee Shop.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadMenu()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadMenu])

  const filteredRows = useMemo(
    () => rows.filter((row) => matchesSearch(row, searchQuery)),
    [rows, searchQuery],
  )

  const sortedRows = useMemo(
    () => sortRows(filteredRows, sortConfig),
    [filteredRows, sortConfig],
  )

  const categoryOptions = useMemo(
    () => Array.from(
      new Set(
        rows
          .map((row) => String(row?.kategoriMenu ?? '').trim())
          .filter(Boolean),
      ),
    ).sort((firstCategory, secondCategory) => firstCategory.localeCompare(secondCategory, 'id-ID')),
    [rows],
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

  const handleCreateMenu = async (form) => {
    const validationResult = validateMenuForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createMenuRequest(validationResult.data)
      await loadMenu()
      resetModalState()
      alert.success(result?.message || 'Menu berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan menu.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateMenu = async (form) => {
    if (!editingRow?.menuId) {
      setModalError('Data menu yang akan diedit tidak ditemukan.')
      return
    }

    const validationResult = validateMenuForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updateMenuRequest(
        editingRow.menuId,
        validationResult.data,
      )
      await loadMenu()
      setEditingRow(null)
      alert.success(result?.message || 'Menu berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui menu.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteMenu = async (row) => {
    if (!row?.menuId) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Menu',
      message: `Menu "${row.namaMenu}" akan dihapus dari daftar menu Coffee Shop.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteMenuRequest(row.menuId)
      await loadMenu()

      if (detailRow?.menuId === row.menuId) {
        setDetailRow(null)
      }

      if (editingRow?.menuId === row.menuId) {
        setEditingRow(null)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Menu berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus menu.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleImportButtonClick = () => {
    importInputRef.current?.click()
  }

  const handleImportMenus = async (event) => {
    const input = event.target
    const file = input.files?.[0]

    if (!file) {
      return
    }

    setIsImporting(true)

    try {
      const result = await importMenusExcelRequest(file)
      await loadMenu()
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
      key: 'linkFotoMenu',
      label: 'Foto',
      sortable: false,
      align: 'center',
      render: (_, row) => (
        row.linkFotoMenu ? (
          <img
            src={row.linkFotoMenu}
            alt={row.namaMenu}
            className="rounded border object-fit-cover"
            style={{ width: '52px', height: '52px' }}
          />
        ) : (
          <div
            className="d-inline-flex align-items-center justify-content-center rounded border bg-light text-muted small fw-semibold"
            style={{ width: '52px', height: '52px' }}
          >
            N/A
          </div>
        )
      ),
    },
    {
      key: 'namaMenu',
      label: 'Nama Menu',
    },
    {
      key: 'kategoriMenu',
      label: 'Kategori',
      align: 'center',
    },
    {
      key: 'hargaJualMenu',
      label: 'Harga Jual',
      align: 'right',
      render: (_, row) => row.hargaJualMenuDisplay,
    },
    {
      key: 'hargaPokokMenu',
      label: 'HPP',
      align: 'right',
      render: (_, row) => row.hargaPokokMenuDisplay,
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
              onClick: () => handleDeleteMenu(row),
              color: 'var(--error)',
            },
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
        onChange={handleImportMenus}
      />

      <DataTable
        title="Data Menu Coffee Shop"
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data menu Coffee Shop.'}
        onRowClick={(row) => setDetailRow(row)}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari ID, nama, atau kategori menu..."
            className="w-100"
          />
        )}
        headerActions={(
          <div className="d-flex flex-wrap gap-2">
            <ButtonAdd
              label="Tambah Menu"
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
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
        onSort={(key, direction) => {
          if (key === 'actions' || key === 'row_number' || key === 'linkFotoMenu') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <MenuFormModal
        key={isCreateModalOpen ? 'create-menu-open' : 'create-menu-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Menu Coffee Shop"
        submitLabel="Simpan"
        initialData={null}
        categories={categoryOptions}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={resetModalState}
        onSubmit={handleCreateMenu}
      />

      <MenuFormModal
        key={editingRow?.id ?? 'edit-menu-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Menu Coffee Shop"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        categories={categoryOptions}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdateMenu}
      />

      <MenuDetailModal
        isOpen={Boolean(detailRow)}
        data={detailRow}
        onClose={() => setDetailRow(null)}
      />
    </>
  )
}

export default KelolaMenuPage
