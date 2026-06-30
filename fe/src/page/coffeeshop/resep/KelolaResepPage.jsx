import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { ButtonAdd } from '../../../components/ui/Buttons.jsx'
import { MENU_BASE_PATH } from '../../../api/coffeeshop/api-routes.js'
import { getBahanBakuListRequest } from '../../../api/coffeeshop/bahan-baku-api.js'
import { getMenuListRequest } from '../../../api/coffeeshop/menu-api.js'
import {
  createRecipeRequest,
  deleteRecipeRequest,
  getRecipeByIdRequest,
  getRecipeListRequest,
  importRecipesExcelRequest,
  updateRecipeRequest,
} from '../../../api/coffeeshop/resep-api.js'
import { useAlert } from '../../../hooks/useAlert.js'
import RecipeFormModal from './components/RecipeFormModal.jsx'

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

  const normalizedValue = String(value ?? '')
    .replace(/[^\d.,-]/g, '')
    .replace(',', '.')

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
  const hargaPokokMenu = toNumber(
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
    linkFotoMenu: String(
      item?.link_foto_menu
        ?? item?.linkFotoMenu
        ?? item?.LINK_FOTO_MENU
        ?? '',
    ).trim(),
  }
}

function normalizeBahanBakuRow(item, index = 0) {
  const bahanBakuId = Number(
    item?.id_bahan_baku
      ?? item?.bahanBakuId
      ?? item?.ID_BAHAN_BAKU
      ?? item?.id
      ?? 0,
  )
  const kuantitiStokBahan = toNumber(
    item?.kuantiti_stok_bahan
      ?? item?.kuantitiStokBahan
      ?? item?.KUANTITI_STOK_BAHAN
      ?? 0,
  )
  const hargaBeli = toNumber(
    item?.harga_beli
      ?? item?.hargaBeli
      ?? item?.HARGA_BELI
      ?? 0,
  )

  return {
    id: bahanBakuId || `bahan-baku-${index}`,
    bahanBakuId,
    namaBahan:
      String(
        item?.nama_bahan
          ?? item?.namaBahan
          ?? item?.NAMA_BAHAN
          ?? '-',
      ).trim() || '-',
    kuantitiStokBahan: Number.isFinite(kuantitiStokBahan) ? kuantitiStokBahan : 0,
    kuantitiStokBahanDisplay: formatDecimal(kuantitiStokBahan),
    satuanBahanBaku:
      String(
        item?.satuan_bahan_baku
          ?? item?.satuanBahanBaku
          ?? item?.SATUAN_BAHAN_BAKU
          ?? '-',
      ).trim() || '-',
    hargaBeli: Number.isFinite(hargaBeli) ? hargaBeli : 0,
    hargaBeliDisplay: formatCurrency(hargaBeli),
  }
}

function normalizeRecipeRow(item, index = 0) {
  const recipeId = Number(
    item?.id_dt_resep
      ?? item?.recipeId
      ?? item?.ID_DT_RESEP
      ?? item?.id
      ?? 0,
  )
  const menuId = Number(
    item?.id_menu_coffeeshop
      ?? item?.menuId
      ?? item?.ID_MENU_COFFEESHOP
      ?? 0,
  )
  const bahanBakuId = Number(
    item?.id_bahan_baku
      ?? item?.bahanBakuId
      ?? item?.ID_BAHAN_BAKU
      ?? 0,
  )
  const kuantiti = toNumber(
    item?.kuantiti
      ?? item?.KUANTITI_BAHAN_RESEP
      ?? 0,
  )

  return {
    id: recipeId || `recipe-${index}`,
    recipeId,
    menuId,
    menuName: String(item?.menu ?? item?.namaMenu ?? '-').trim() || '-',
    bahanBakuId,
    namaBahanBaku:
      String(
        item?.nama_bahan_baku
          ?? item?.namaBahanBaku
          ?? item?.nama_bahan
          ?? '-',
      ).trim() || '-',
    bahanBakuNonaktif: Boolean(item?.bahan_baku_nonaktif ?? item?.bahanBakuNonaktif),
    kuantiti: Number.isFinite(kuantiti) ? kuantiti : 0,
    kuantitiDisplay: formatDecimal(kuantiti),
    satuan: String(item?.satuan ?? item?.SATUAN_BAHAN_RESEP ?? '-').trim() || '-',
  }
}

function validateRecipeForm(form) {
  const menuId = Number(form?.menuId ?? 0)
  const bahanBakuId = Number(form?.bahanBakuId ?? 0)
  const kuantiti = toNumber(form?.kuantiti)
  const satuan = String(form?.satuan ?? '').trim()

  if (!Number.isInteger(menuId) || menuId <= 0) {
    return { error: 'Menu wajib dipilih.' }
  }

  if (!Number.isInteger(bahanBakuId) || bahanBakuId <= 0) {
    return { error: 'Bahan baku wajib dipilih.' }
  }

  if (!Number.isFinite(kuantiti) || kuantiti <= 0) {
    return { error: 'Kuantiti resep harus berupa angka lebih dari 0.' }
  }

  if (!satuan) {
    return { error: 'Satuan resep wajib diisi.' }
  }

  return {
    data: {
      id_menu_coffeeshop: menuId,
      id_bahan_baku: bahanBakuId,
      kuantiti,
      satuan,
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
    ? `${payload?.message || 'Import resep berhasil diproses.'} (${summary})`
    : payload?.message || 'Import resep berhasil diproses.'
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

  const mainMessage = error?.data?.message || error?.message || 'Gagal import resep dari Excel.'
  const uniqueDetails = detailMessages.filter(msg => {
    const cleanMsg = msg.replace(/^[^:]+:\s*/, '').trim()
    return cleanMsg !== mainMessage.trim() && msg.trim() !== mainMessage.trim()
  })

  if (uniqueDetails.length === 0) {
    return mainMessage
  }

  return `${mainMessage} ${uniqueDetails.slice(0, 2).join(' | ')}`
}

function fetchUniqueRows(payload, normalizer) {
  return Array.from(
    new Map(
      extractRows(unwrapData(payload)).map((item, index) => {
        const normalizedRow = normalizer(item, index)
        return [String(normalizedRow.id), normalizedRow]
      }),
    ).values(),
  )
}

function normalizeSingleRow(payload, normalizer) {
  const rows = fetchUniqueRows(payload, normalizer)
  return rows[0] ?? null
}

async function fetchAllBahanBaku() {
  const firstPayload = await getBahanBakuListRequest('', {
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
    requests.push(getBahanBakuListRequest('', {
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

function matchesRecipeSearch(row, searchText) {
  const normalizedSearch = String(searchText ?? '').trim().toLowerCase()

  if (!normalizedSearch) {
    return true
  }

  return [
    row?.recipeId,
    row?.menuName,
    row?.namaBahanBaku,
    row?.satuan,
    row?.stokTersedia,
    row?.statusBahanLabel,
  ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
}

function KelolaResepPage() {
  const alert = useAlert()
  const importInputRef = useRef(null)
  const [menus, setMenus] = useState([])
  const [ingredients, setIngredients] = useState([])
  const [recipeRows, setRecipeRows] = useState([])
  const [selectedMenuId, setSelectedMenuId] = useState(null)
  const [isLoadingMenus, setIsLoadingMenus] = useState(true)
  const [isLoadingIngredients, setIsLoadingIngredients] = useState(true)
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [menuError, setMenuError] = useState('')
  const [recipeError, setRecipeError] = useState('')
  const [menuSearchInput, setMenuSearchInput] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({
    key: 'recipeId',
    direction: 'asc',
  })
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [modalError, setModalError] = useState('')

  const loadMenus = useCallback(async () => {
    setIsLoadingMenus(true)
    setMenuError('')

    try {
      const payload = await getMenuListRequest(MENU_BASE_PATH)
      const normalizedRows = fetchUniqueRows(payload, normalizeMenuRow)

      setMenus(normalizedRows)
      setSelectedMenuId((currentSelectedMenuId) => {
        if (!normalizedRows.length) {
          return null
        }

        if (
          currentSelectedMenuId
          && normalizedRows.some((row) => row.menuId === currentSelectedMenuId)
        ) {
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

  const loadIngredients = useCallback(async () => {
    setIsLoadingIngredients(true)

    try {
      const payload = await fetchAllBahanBaku()
      const normalizedRows = fetchUniqueRows(payload, normalizeBahanBakuRow)
      setIngredients(normalizedRows)
    } catch {
      setIngredients([])
    } finally {
      setIsLoadingIngredients(false)
    }
  }, [])

  const loadRecipes = useCallback(async (menuId) => {
    if (!menuId) {
      setRecipeRows([])
      setRecipeError('')
      setIsLoadingRecipes(false)
      return
    }

    setIsLoadingRecipes(true)
    setRecipeError('')

    try {
      const payload = await getRecipeListRequest({
        menuId,
        paginate: false,
      })
      const normalizedRows = fetchUniqueRows(payload, normalizeRecipeRow)
      setRecipeRows(normalizedRows)
    } catch (error) {
      setRecipeRows([])
      setRecipeError(error?.message || 'Gagal memuat data resep.')
    } finally {
      setIsLoadingRecipes(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void Promise.all([loadMenus(), loadIngredients()])
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadIngredients, loadMenus])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadRecipes(selectedMenuId)
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadRecipes, selectedMenuId])

  const ingredientMap = useMemo(
    () => new Map(ingredients.map((ingredient) => [ingredient.bahanBakuId, ingredient])),
    [ingredients],
  )

  const selectedMenu = useMemo(
    () => menus.find((menu) => menu.menuId === selectedMenuId) ?? null,
    [menus, selectedMenuId],
  )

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

  const enrichedRecipeRows = useMemo(
    () => recipeRows.map((row) => {
      const ingredient = ingredientMap.get(row.bahanBakuId)

      return {
        ...row,
        namaBahanBaku: row.namaBahanBaku || ingredient?.namaBahan || '-',
        stokTersedia: ingredient
          ? `${ingredient.kuantitiStokBahanDisplay} ${ingredient.satuanBahanBaku}`
          : '-',
        hargaBeliDisplay: ingredient?.hargaBeliDisplay || 'Rp0',
        statusBahanLabel: row.bahanBakuNonaktif ? 'Nonaktif' : 'Aktif',
      }
    }),
    [ingredientMap, recipeRows],
  )

  const filteredRecipeRows = useMemo(
    () => enrichedRecipeRows.filter((row) => matchesRecipeSearch(row, searchQuery)),
    [enrichedRecipeRows, searchQuery],
  )

  const sortedRecipeRows = useMemo(
    () => sortRows(filteredRecipeRows, sortConfig),
    [filteredRecipeRows, sortConfig],
  )

  const totalRows = sortedRecipeRows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedRows = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * perPage
    return sortedRecipeRows.slice(startIndex, startIndex + perPage)
  }, [perPage, safeCurrentPage, sortedRecipeRows])

  const meta = {
    current_page: safeCurrentPage,
    last_page: totalPages,
    per_page: perPage,
    total: totalRows,
  }

  const ingredientOptions = useMemo(
    () => ingredients.map((ingredient) => ({
      value: String(ingredient.bahanBakuId),
      label: `${ingredient.namaBahan} - stok ${ingredient.kuantitiStokBahanDisplay} ${ingredient.satuanBahanBaku}`,
      satuan: ingredient.satuanBahanBaku,
    })),
    [ingredients],
  )

  const resetModalState = () => {
    setModalError('')
    setEditingRow(null)
    setIsCreateModalOpen(false)
  }

  const prepareMenuSelectionChange = () => {
    setCurrentPage(1)
    setEditingRow(null)
    setModalError('')
    setSearchInput('')
    setSearchQuery('')
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleOpenRecipeEdit = async (row) => {
    if (!row?.recipeId) {
      setModalError('Data resep yang akan diedit tidak ditemukan.')
      return
    }

    setModalError('')

    try {
      const payload = await getRecipeByIdRequest(row.recipeId)
      const normalizedRow = normalizeSingleRow(payload, normalizeRecipeRow)

      setEditingRow(normalizedRow ?? row)
    } catch (error) {
      alert.error(error?.message || 'Gagal memuat data resep.')
    }
  }

  const handleCreateRecipe = async (form) => {
    const validationResult = validateRecipeForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    const nextMenuId = validationResult.data.id_menu_coffeeshop

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await createRecipeRequest(validationResult.data)
      await loadMenus()

      if (nextMenuId === selectedMenuId) {
        await loadRecipes(nextMenuId)
      } else {
        prepareMenuSelectionChange()
        setSelectedMenuId(nextMenuId)
      }

      resetModalState()
      alert.success(result?.message || 'Resep berhasil ditambahkan.')
    } catch (error) {
      setModalError(error?.message || 'Gagal menambahkan resep.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateRecipe = async (form) => {
    if (!editingRow?.recipeId) {
      setModalError('Data resep yang akan diedit tidak ditemukan.')
      return
    }

    const validationResult = validateRecipeForm(form)

    if (validationResult.error) {
      setModalError(validationResult.error)
      return
    }

    const nextMenuId = validationResult.data.id_menu_coffeeshop

    setIsSubmitting(true)
    setModalError('')

    try {
      const result = await updateRecipeRequest(
        editingRow.recipeId,
        validationResult.data,
      )
      await loadMenus()

      if (nextMenuId === selectedMenuId) {
        await loadRecipes(selectedMenuId)
      } else {
        prepareMenuSelectionChange()
        setSelectedMenuId(nextMenuId)
      }

      setEditingRow(null)
      alert.success(result?.message || 'Resep berhasil diperbarui.')
    } catch (error) {
      setModalError(error?.message || 'Gagal memperbarui resep.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteRecipe = async (row) => {
    if (!row?.recipeId) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus Resep',
      message: `Bahan "${row.namaBahanBaku}" akan dihapus dari resep menu "${row.menuName}".`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteRecipeRequest(row.recipeId)
      await Promise.all([
        loadMenus(),
        loadRecipes(selectedMenuId),
      ])

      if (editingRow?.recipeId === row.recipeId) {
        setEditingRow(null)
      }

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Resep berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus resep.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleImportButtonClick = () => {
    importInputRef.current?.click()
  }

  const handleImportRecipes = async (event) => {
    const input = event.target
    const file = input.files?.[0]

    if (!file) {
      return
    }

    setIsImporting(true)

    try {
      const result = await importRecipesExcelRequest(file)
      await Promise.all([
        loadMenus(),
        loadRecipes(selectedMenuId),
      ])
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
      key: 'namaBahanBaku',
      label: 'Bahan Baku',
    },
    {
      key: 'kuantiti',
      label: 'Kuantiti',
      align: 'right',
      render: (_, row) => row.kuantitiDisplay,
    },
    {
      key: 'satuan',
      label: 'Satuan',
      align: 'center',
    },
    {
      key: 'stokTersedia',
      label: 'Stok Tersedia',
      sortable: false,
      align: 'center',
    },
    {
      key: 'statusBahanLabel',
      label: 'Status Bahan',
      align: 'center',
      render: (_, row) => (
        <span className={`badge ${row.bahanBakuNonaktif ? 'text-bg-warning' : 'text-bg-success'}`}>
          {row.statusBahanLabel}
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
              onClick: () => {
                void handleOpenRecipeEdit(row)
              },
              color: 'var(--brand-secondary-500)',
            },
            {
              label: 'Hapus',
              onClick: () => handleDeleteRecipe(row),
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
        onChange={handleImportRecipes}
      />

      <div className="d-flex flex-column flex-xl-row align-items-start gap-3">
        <div className="w-100 flex-shrink-0" style={{ maxWidth: '420px' }}>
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
                style={{ maxHeight: '540px', overflowY: 'auto' }}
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

        <div className="w-100 flex-grow-1">
          <DataTable
            title={selectedMenu ? `Resep Menu: ${selectedMenu.namaMenu}` : 'Data Resep Coffee Shop'}
            columns={columns}
            data={paginatedRows}
            loading={isLoadingRecipes}
            emptyText={
              recipeError
              || (selectedMenuId
                ? 'Belum ada resep untuk menu yang dipilih.'
                : 'Pilih menu terlebih dahulu untuk melihat resep.')
            }
            searchActions={(
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onSearch={handleSearch}
                placeholder="Cari bahan, satuan, atau status..."
                className="w-100"
              />
            )}
            headerActions={(
              <div className="d-flex flex-wrap gap-2">
                <ButtonAdd
                  label="Tambah Resep"
                  onClick={() => {
                    setIsCreateModalOpen(true)
                    setModalError('')
                  }}
                  className="flex-shrink-0"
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
              if (key === 'actions' || key === 'row_number' || key === 'stokTersedia') {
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

      <RecipeFormModal
        key={isCreateModalOpen ? `create-recipe-${selectedMenuId || 'none'}` : 'create-recipe-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Resep"
        submitLabel="Simpan"
        initialData={null}
        defaultMenuId={selectedMenuId}
        ingredientOptions={ingredientOptions}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        isIngredientLoading={isLoadingIngredients}
        onClose={resetModalState}
        onSubmit={handleCreateRecipe}
      />

      <RecipeFormModal
        key={editingRow?.id ?? 'edit-recipe-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Resep"
        submitLabel="Simpan Perubahan"
        initialData={editingRow}
        defaultMenuId={selectedMenuId}
        ingredientOptions={ingredientOptions}
        errorMessage={modalError}
        isSubmitting={isSubmitting}
        isIngredientLoading={isLoadingIngredients}
        onClose={() => {
          setEditingRow(null)
          setModalError('')
        }}
        onSubmit={handleUpdateRecipe}
      />
    </>
  )
}

export default KelolaResepPage
