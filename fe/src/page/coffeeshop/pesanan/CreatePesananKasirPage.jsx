import { startTransition, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../../../components/ui/Button.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import Select from '../../../components/ui/Select.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import {
  createKasirOrderRequest,
  getKasirMenuOptionsRequest,
} from '../../../api/coffeeshop/kasir-order-api.js'
import Chips from '../shared/components/Chips.jsx'
import CompactPagination from '../shared/components/CompactPagination.jsx'
import {
  CartItemRow,
  KasirMenuCard,
  ShoppingBagIcon,
} from './components/KasirOrderComponents.jsx'

const API_URL =
  import.meta.env.VITE_API_URL
  || import.meta.env.API_URL
  || 'http://127.0.0.1:8000/api'
const API_ASSET_BASE_URL = API_URL.replace(/\/api\/?$/, '')

const ORDER_TYPE_OPTIONS = [
  { label: 'Dine In', value: 'dine_in' },
  { label: 'Pre-Order', value: 'pre_order' },
]

const PAYMENT_METHOD_OPTIONS = [
  { label: 'Tunai', value: 'Tunai' },
  { label: 'QRIS', value: 'QRIS' },
]

const PAYMENT_TIMING_OPTIONS = [
  { label: 'Bayar Nanti', value: 'later' },
  { label: 'Langsung Dibayar', value: 'immediate' },
]

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const formatKasirCurrency = (value) => currencyFormatter.format(Number(value || 0))

const extractKasirMenuRows = (payload) => {
  if (Array.isArray(payload)) {
    return payload
  }

  if (!payload || typeof payload !== 'object') {
    return []
  }

  if (Array.isArray(payload.menu)) {
    return payload.menu
  }

  if (Array.isArray(payload.items)) {
    return payload.items
  }

  if (Array.isArray(payload.data)) {
    return payload.data
  }

  return []
}

const buildCategoryOptions = (menus = []) => {
  const categories = menus
    .map((menu) => String(menu?.category ?? '').trim())
    .filter(Boolean)

  return [
    { label: 'Semua', value: 'all' },
    ...[...new Set(categories)].map((category) => ({
      label: category,
      value: category,
    })),
  ]
}

const sanitizeCustomerName = (value) => String(value ?? '').slice(0, 25)
const sanitizeAddress = (value) => String(value ?? '').slice(0, 100)
const parseCurrencyInput = (value) =>
  Number(String(value ?? '').replace(/[^0-9]/g, '')) || 0
const formatCurrencyInput = (value) =>
  Number(value || 0).toLocaleString('id-ID')
const isCashPaymentMethod = (value) =>
  String(value ?? '').trim().toLowerCase() === 'tunai'

const resolveMenuImageUrl = (value) => {
  const imagePath = String(value ?? '').trim()

  if (!imagePath) {
    return ''
  }

  if (/^(https?:|data:|blob:)/i.test(imagePath)) {
    return imagePath
  }

  try {
    return new URL(
      imagePath.startsWith('/') ? imagePath : `/${imagePath}`,
      `${API_ASSET_BASE_URL}/`,
    ).toString()
  } catch {
    return imagePath
  }
}

const normalizeKasirMenuOption = (item) => ({
  menuId: String(
    item?.menuId
      ?? item?.id_menu_coffeeshop
      ?? item?.ID_MENU_COFFEESHOP
      ?? '',
  ),
  finalPrice: Number(
    item?.finalPrice
      ?? item?.harga_final
      ?? item?.HARGA_FINAL
      ?? 0,
  ) || 0,
  discountAmount: Number(
    item?.discountAmount
      ?? item?.potongan_promo
      ?? item?.POTONGAN_PROMO
      ?? 0,
  ) || 0,
  stockAvailable: Number(
    item?.stockAvailable
      ?? item?.stok_tersedia
      ?? item?.STOK_TERSEDIA
      ?? 0,
  ) || 0,
  name: String(
    item?.name
      ?? item?.nama_menu_coffeeshop
      ?? item?.NAMA_MENU_COFFEESHOP
      ?? '-',
  ).trim() || '-',
  category: String(
    item?.category
      ?? item?.kategori_menu
      ?? item?.KATEGORI_MENU
      ?? 'Tanpa kategori',
  ).trim() || 'Tanpa kategori',
  image: String(
    item?.image
      ?? item?.link_foto_menu
      ?? item?.LINK_FOTO_MENU
      ?? '',
  ).trim()
    ? resolveMenuImageUrl(
      item?.image
        ?? item?.link_foto_menu
        ?? item?.LINK_FOTO_MENU
        ?? '',
    )
    : '',
  basePrice: Number(
    item?.basePrice
      ?? item?.harga_jual_menu
      ?? item?.HARGA_JUAL_MENU
      ?? 0,
  ) || 0,
})

const resolveDiscountAmount = (menu, quantity) =>
  Math.max(0, Number(menu?.discountAmount || 0)) * Math.max(0, Number(quantity || 0))

const toCartLineTotal = (menu, quantity) =>
  Math.max(0, Number(menu?.finalPrice || 0)) * Math.max(0, Number(quantity || 0))

const getTodayDateValue = () => new Date().toISOString().slice(0, 10)

const getMinPreOrderDate = () => {
  const nextDate = new Date()
  nextDate.setDate(nextDate.getDate() + 1)
  return nextDate.toISOString().slice(0, 10)
}

const getMaxPreOrderDate = () => {
  const nextDate = new Date()
  nextDate.setDate(nextDate.getDate() + 30)
  return nextDate.toISOString().slice(0, 10)
}

function CreatePesananKasirPage() {
  const navigate = useNavigate()
  const alert = useAlert()
  const [searchTerm, setSearchTerm] = useState('')
  const deferredSearchTerm = useDeferredValue(searchTerm)
  const [activeCategory, setActiveCategory] = useState('all')
  const [customerName, setCustomerName] = useState('')
  const [orderType, setOrderType] = useState('dine_in')
  const [paymentMethod, setPaymentMethod] = useState('Tunai')
  const [paymentTiming, setPaymentTiming] = useState('later')
  const [cashReceivedInput, setCashReceivedInput] = useState('')
  const [address, setAddress] = useState('')
  const [preOrderDate, setPreOrderDate] = useState(getMinPreOrderDate())
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [menuOptions, setMenuOptions] = useState([])
  const [cartItems, setCartItems] = useState([])
  const [menuError, setMenuError] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [isLoadingMenus, setIsLoadingMenus] = useState(true)
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false)
  const [lastCreatedOrder, setLastCreatedOrder] = useState(null)

  useEffect(() => {
    let isCancelled = false

    const loadMenuOptions = async () => {
      setIsLoadingMenus(true)
      setMenuError('')

      try {
        const cashierMenuPayload = await getKasirMenuOptionsRequest({
          search: deferredSearchTerm || undefined,
          available_only: 0,
        })

        if (isCancelled) {
          return
        }

        const cashierMenus = extractKasirMenuRows(cashierMenuPayload).map(normalizeKasirMenuOption)
        const nextMenus = cashierMenus
          .filter((menu) => Boolean(menu.menuId))
          .map((menu) => ({
            ...menu,
            stockLabel: `Stok ${Math.max(0, Number(menu.stockAvailable || 0))}`,
            isOrderable: Number(menu.stockAvailable || 0) > 0,
            finalPrice: Math.max(0, Number(menu.finalPrice || menu.basePrice || 0)),
            discountAmount: Math.max(0, Number(menu.discountAmount || 0)),
          }))

        startTransition(() => {
          setMenuOptions(nextMenus)
        })
      } catch (error) {
        if (isCancelled) {
          return
        }

        setMenuOptions([])
        setMenuError(error?.message || 'Daftar menu kasir belum bisa dimuat.')
      } finally {
        if (!isCancelled) {
          setIsLoadingMenus(false)
        }
      }
    }

    void loadMenuOptions()

    return () => {
      isCancelled = true
    }
  }, [deferredSearchTerm])

  const categoryOptions = useMemo(
    () => buildCategoryOptions(menuOptions),
    [menuOptions],
  )
  const resolvedActiveCategory = categoryOptions.some((option) => option.value === activeCategory)
    ? activeCategory
    : 'all'

  const filteredMenus = useMemo(() => {
    const normalizedSearch = String(deferredSearchTerm ?? '').trim().toLowerCase()

    return menuOptions.filter((menu) => {
      if (resolvedActiveCategory !== 'all' && menu.category !== resolvedActiveCategory) {
        return false
      }

      if (!normalizedSearch) {
        return true
      }

      return [menu.name, menu.category]
        .some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
    })
  }, [deferredSearchTerm, menuOptions, resolvedActiveCategory])

  const totalPages = Math.max(1, Math.ceil(filteredMenus.length / pageSize))
  const resolvedCurrentPage = Math.min(currentPage, totalPages)
  const currentItemsStart = filteredMenus.length
    ? (resolvedCurrentPage - 1) * pageSize + 1
    : 0
  const currentItemsEnd = filteredMenus.length
    ? Math.min(resolvedCurrentPage * pageSize, filteredMenus.length)
    : 0
  const paginatedMenus = useMemo(
    () =>
      filteredMenus.slice(
        (resolvedCurrentPage - 1) * pageSize,
        resolvedCurrentPage * pageSize,
      ),
    [filteredMenus, resolvedCurrentPage, pageSize],
  )

  const subtotal = useMemo(
    () => cartItems.reduce((total, item) => total + item.lineTotal, 0),
    [cartItems],
  )
  const discountAmount = useMemo(
    () => cartItems.reduce((total, item) => total + item.discountAmount, 0),
    [cartItems],
  )
  const totalPrice = Math.max(0, subtotal)
  const recommendedDownPayment = orderType === 'pre_order'
    ? Math.round(totalPrice / 2)
    : 0
  const isImmediatePayment = paymentTiming === 'immediate'
  const isCashPayment = isCashPaymentMethod(paymentMethod)
  const immediatePaymentAmount = orderType === 'pre_order'
    ? recommendedDownPayment
    : totalPrice
  const shouldShowCashPaymentFields = isImmediatePayment && isCashPayment
  const cashReceivedValue = parseCurrencyInput(cashReceivedInput)
  const changeAmount = Math.max(cashReceivedValue - immediatePaymentAmount, 0)
  const cashShortfall = Math.max(immediatePaymentAmount - cashReceivedValue, 0)

  const handleAddMenu = (menu) => {
    setCheckoutError('')

    if (!menu?.isOrderable) {
      alert.error(`Menu ${menu.name} belum bisa dipesan karena stok belum tersedia.`)
      return
    }

    setCartItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.menuId === menu.menuId)
      const nextQuantity = Math.max(0, Number(existingItem?.qty || 0) + 1)

      if (nextQuantity > Number(menu.stockAvailable || 0)) {
        alert.error(`Stok ${menu.name} tidak mencukupi.`)
        return currentItems
      }

      if (existingItem) {
        return currentItems.map((item) =>
          item.menuId === menu.menuId
            ? {
                ...item,
                qty: nextQuantity,
                lineTotal: toCartLineTotal(menu, nextQuantity),
                discountAmount: resolveDiscountAmount(menu, nextQuantity),
              }
            : item,
        )
      }

      return [
        ...currentItems,
        {
          menuId: menu.menuId,
          name: menu.name,
          category: menu.category,
          image: menu.image || '',
          qty: 1,
          unitPrice: Number(menu.finalPrice || 0),
          lineTotal: toCartLineTotal(menu, 1),
          discountAmount: resolveDiscountAmount(menu, 1),
          stockAvailable: Number(menu.stockAvailable || 0),
        },
      ]
    })
  }

  const handleIncreaseQty = (menuId) => {
    const menu = menuOptions.find((item) => item.menuId === menuId)

    if (!menu) {
      return
    }

    handleAddMenu(menu)
  }

  const handleDecreaseQty = (menuId) => {
    setCheckoutError('')

    setCartItems((currentItems) =>
      currentItems
        .map((item) => {
          if (item.menuId !== menuId) {
            return item
          }

          const nextQuantity = Math.max(0, item.qty - 1)

          if (nextQuantity === 0) {
            return null
          }

          return {
            ...item,
            qty: nextQuantity,
            lineTotal: item.unitPrice * nextQuantity,
            discountAmount:
              nextQuantity > 0
                ? item.discountAmount / item.qty * nextQuantity
                : 0,
          }
        })
        .filter(Boolean),
    )
  }

  const handleCheckout = async () => {
    const trimmedCustomerName = sanitizeCustomerName(customerName).trim()
    const trimmedAddress = sanitizeAddress(address).trim()

    if (!trimmedCustomerName) {
      setCheckoutError('Nama pelanggan wajib diisi.')
      return
    }

    if (orderType === 'pre_order' && !trimmedAddress) {
      setCheckoutError('Alamat pemesan wajib diisi untuk pre-order.')
      return
    }

    if (orderType === 'pre_order' && !preOrderDate) {
      setCheckoutError('Tanggal pre-order wajib diisi.')
      return
    }

    if (!cartItems.length) {
      setCheckoutError('Tambahkan minimal satu menu ke pesanan.')
      return
    }

    if (shouldShowCashPaymentFields && cashReceivedValue < immediatePaymentAmount) {
      setCheckoutError('Nominal uang pelanggan masih kurang untuk pembayaran tunai.')
      return
    }

    setIsSubmittingOrder(true)
    setCheckoutError('')

    try {
      const response = await createKasirOrderRequest({
        NAMA_PEMBELI: trimmedCustomerName,
        JENIS_PENJUALAN: orderType,
        METODE_BAYAR: paymentMethod,
        LANGSUNG_BAYAR: isImmediatePayment,
        ALAMAT_PEMBELI: orderType === 'pre_order' ? trimmedAddress : undefined,
        TGL_PEMESANAN: orderType === 'pre_order' ? preOrderDate : getTodayDateValue(),
        DP_PENJUALAN: orderType === 'pre_order' ? recommendedDownPayment : 0,
        items: cartItems.map((item) => ({
          ID_MENU_COFFEESHOP: Number(item.menuId),
          JML_ITEM_PENJUALAN: item.qty,
        })),
      })

      const createdOrder = response?.order ?? response

      setLastCreatedOrder({
        orderNumber: createdOrder?.orderNumber || createdOrder?.ORDER_NUMBER || '-',
        customerName: createdOrder?.customerName || createdOrder?.NAMA_PEMBELI || trimmedCustomerName,
        type: createdOrder?.type || createdOrder?.JENIS_PENJUALAN_KEY || orderType,
      })
      setCartItems([])
      setCustomerName('')
      setAddress('')
      setOrderType('dine_in')
      setPaymentMethod('Tunai')
      setPaymentTiming('later')
      setCashReceivedInput('')
      setPreOrderDate(getMinPreOrderDate())

      alert.success(
        isImmediatePayment
          ? `Pesanan ${(createdOrder?.orderNumber || createdOrder?.ORDER_NUMBER || '').trim()} berhasil dibuat dan langsung dibayar.`
          : `Pesanan ${(createdOrder?.orderNumber || createdOrder?.ORDER_NUMBER || '').trim()} berhasil dibuat.`,
      )
    } catch (error) {
      setCheckoutError(error?.message || 'Pesanan kasir belum berhasil dibuat.')
    } finally {
      setIsSubmittingOrder(false)
    }
  }

  const handleOpenQueue = () => {
    navigate(
      lastCreatedOrder?.type === 'pre_order'
        ? '/coffeeshop/pre-order'
        : '/coffeeshop/penyerahan-pesanan',
    )
  }

  const totalQuantity = cartItems.reduce((total, item) => total + item.qty, 0)
  const totalReadyMenus = menuOptions.filter((menu) => menu.isOrderable).length

  return (
    <div className="flex min-h-full flex-1 flex-col gap-5 p-5 lg:p-6">
      <section className="rounded-[28px] border border-[#e1e7f0] bg-[linear-gradient(180deg,#ffffff_0%,#f9fbfe_100%)] p-4 shadow-[0_18px_40px_rgba(31,48,79,0.06)] lg:p-5">
        <div className="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
          <div className="rounded-[26px] border border-[#edf1f6] bg-white p-4 shadow-[0_14px_32px_rgba(27,36,52,0.05)] sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#dbe4f0] bg-[#f7faff] px-3 py-1 text-xs font-semibold text-[#4f5e75]">
                    {menuOptions.length} menu aktif
                  </span>
                  <span className="rounded-full border border-[#dbe4f0] bg-white px-3 py-1 text-xs font-semibold text-[#4f5e75]">
                    {categoryOptions.length - 1} kategori
                  </span>
                  <span className="rounded-full border border-[#d7e6d8] bg-[#f3fbf4] px-3 py-1 text-xs font-semibold text-[#39724b]">
                    {totalReadyMenus} siap dipesan
                  </span>
                </div>
              </div>

              <SearchInput
                value={searchTerm}
                onChange={(value) => {
                  setSearchTerm(value)
                  setCurrentPage(1)
                }}
                placeholder="Cari menu"
                className="w-full lg:max-w-[320px]"
              />
            </div>

            <div className="mt-4 rounded-[24px] border border-[#eef1f6] bg-[#fbfcfe] p-3.5 sm:p-4">
              <Chips
                items={categoryOptions}
                active={resolvedActiveCategory}
                onChange={(value) => {
                  setActiveCategory(value)
                  setCurrentPage(1)
                }}
              />

              {menuError ? (
                <div className="mt-5 rounded-[18px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3 text-sm text-[#c24343]">
                  {menuError}
                </div>
              ) : null}

              {isLoadingMenus ? (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={`kasir-menu-skeleton-${index + 1}`}
                      className="h-[128px] animate-pulse rounded-[22px] border border-[#e7edf5] bg-white"
                    />
                  ))}
                </div>
              ) : paginatedMenus.length ? (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {paginatedMenus.map((menu) => (
                    <KasirMenuCard
                      key={menu.menuId}
                      menu={menu}
                      onAdd={handleAddMenu}
                      isDisabled={isSubmittingOrder}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-[22px] border border-dashed border-[#d7deeb] bg-white px-4 py-12 text-center">
                  <p className="text-lg font-semibold text-[#17202f]">Menu tidak ditemukan</p>
                  <p className="mt-2 text-sm text-[#6f7787]">
                    Ubah kata kunci pencarian atau kategori menu yang dipilih.
                  </p>
                </div>
              )}

              <div className="mt-5">
                <CompactPagination
                  currentPage={resolvedCurrentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  totalItems={filteredMenus.length}
                  pageSize={pageSize}
                  onPageSizeChange={setPageSize}
                />
              </div>
            </div>
          </div>

          <aside className="rounded-[26px] border border-[#e1e7f0] bg-white shadow-[0_18px_38px_rgba(31,48,79,0.07)] xl:sticky xl:top-6">
            <div className="border-b border-[#edf1f6] px-4 py-4 sm:px-5">
              <div className="rounded-[22px] border border-[#e7edf5] bg-[#fbfcfe] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7c8798]">
                  Data Pemesan
                </p>
                <label className="mt-3 block text-sm font-medium text-[#6f7787]">
                  Nama pelanggan
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(sanitizeCustomerName(event.target.value))}
                    placeholder="Contoh: Budi"
                    className="mt-2 h-12 w-full rounded-[18px] border border-[#dde3ee] bg-white px-4 text-base font-semibold text-[#17202f] outline-none transition focus:border-[#2f4f84]"
                  />
                </label>

                <p className="mt-3 text-sm text-[#7c8798]">
                  {lastCreatedOrder
                    ? `Pesanan terakhir: ${lastCreatedOrder.orderNumber}`
                    : isImmediatePayment
                      ? 'Pesanan yang langsung dibayar akan otomatis masuk ke kitchen atau barista.'
                      : 'Pesanan baru akan masuk ke antrian kasir.'}
                </p>
              </div>

              <div className="mt-4 grid gap-3">
                <Select
                  id="kasir-order-type"
                  label="Jenis Pesanan"
                  value={orderType}
                  onChange={(event) => {
                    const nextOrderType = event.target.value

                    setOrderType(nextOrderType)
                    setCurrentPage(1)
                    if (nextOrderType !== 'pre_order') {
                      setAddress('')
                      setPreOrderDate(getMinPreOrderDate())
                    }
                    setCheckoutError('')
                  }}
                  containerClassName="text-sm font-medium text-[#6f7787]"
                  className="mt-2 h-11 rounded-[16px] border-[#dde3ee] bg-white px-4 text-sm text-[#17202f]"
                >
                  {ORDER_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>

                {orderType === 'pre_order' ? (
                  <label className="text-sm font-medium text-[#6f7787]">
                    Tanggal Pre-Order
                    <input
                      type="date"
                      value={preOrderDate}
                      min={getMinPreOrderDate()}
                      max={getMaxPreOrderDate()}
                      onChange={(event) => {
                        setPreOrderDate(event.target.value)
                        setCheckoutError('')
                      }}
                      className="mt-2 h-11 w-full rounded-[16px] border border-[#dde3ee] bg-white px-4 text-sm text-[#17202f] outline-none transition focus:border-[#2f4f84]"
                    />
                  </label>
                ) : null}

                <Select
                  id="kasir-payment-timing"
                  label="Status Pembayaran"
                  value={paymentTiming}
                  onChange={(event) => {
                    const nextPaymentTiming = event.target.value

                    setPaymentTiming(nextPaymentTiming)
                    setCashReceivedInput((currentValue) =>
                      nextPaymentTiming === 'immediate' && isCashPaymentMethod(paymentMethod)
                        ? currentValue || formatCurrencyInput(immediatePaymentAmount)
                        : ''
                    )
                    setCheckoutError('')
                  }}
                  containerClassName="text-sm font-medium text-[#6f7787]"
                  className="mt-2 h-11 rounded-[16px] border-[#dde3ee] bg-white px-4 text-sm text-[#17202f]"
                >
                  {PAYMENT_TIMING_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>

                <Select
                  id="kasir-payment-method"
                  label="Metode Bayar"
                  value={paymentMethod}
                  onChange={(event) => {
                    const nextPaymentMethod = event.target.value

                    setPaymentMethod(nextPaymentMethod)
                    setCashReceivedInput((currentValue) =>
                      isImmediatePayment && isCashPaymentMethod(nextPaymentMethod)
                        ? currentValue || formatCurrencyInput(immediatePaymentAmount)
                        : ''
                    )
                    setCheckoutError('')
                  }}
                  containerClassName="text-sm font-medium text-[#6f7787]"
                  className="mt-2 h-11 rounded-[16px] border-[#dde3ee] bg-white px-4 text-sm text-[#17202f]"
                >
                  {PAYMENT_METHOD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>

              {shouldShowCashPaymentFields ? (
                <div className="mt-4 grid gap-3 rounded-[24px] border border-[#e5ebf4] bg-[#f8fafc] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-[#64748b]">
                      {orderType === 'pre_order' ? 'DP dibayar sekarang' : 'Total dibayar sekarang'}
                    </span>
                    <strong className="text-sm text-[#1f2937]">
                      {formatKasirCurrency(immediatePaymentAmount)}
                    </strong>
                  </div>

                  <label className="flex flex-col gap-2 text-sm text-[#4f5868]">
                    <span>Uang Pelanggan</span>
                    <div className="flex h-11 items-center rounded-2xl border border-[#d5d9e2] bg-white px-4 focus-within:border-[#2f4f84]">
                      <span className="mr-2 text-sm font-medium text-[#64748b]">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cashReceivedInput}
                        disabled={isSubmittingOrder}
                        onChange={(event) => {
                          const nextValue = formatCurrencyInput(parseCurrencyInput(event.target.value))

                          setCashReceivedInput(nextValue === '0' ? '' : nextValue)
                          setCheckoutError('')
                        }}
                        placeholder="Masukkan nominal bayar"
                        className="w-full min-w-0 border-0 bg-transparent p-0 text-sm text-[#1b2434] outline-none placeholder:text-[#9aa2b1] disabled:cursor-not-allowed disabled:text-[#9aa2b1]"
                      />
                    </div>
                  </label>

                  <div className="grid gap-2 rounded-[20px] bg-white px-4 py-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-[#64748b]">Kembalian</span>
                      <strong className="text-[#1f2937]">
                        {formatKasirCurrency(changeAmount)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-[#94a3b8]">Status nominal</span>
                      <span className={cashShortfall > 0 ? 'font-medium text-[#d94a4a]' : 'font-medium text-[#2f4f84]'}>
                        {cashShortfall > 0
                          ? `Kurang ${formatKasirCurrency(cashShortfall)}`
                          : 'Nominal cukup'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}

              <p className="mt-3 text-xs text-[#7c8798]">
                {isImmediatePayment
                  ? orderType === 'pre_order'
                    ? 'Pre-order yang langsung dibayar akan tercatat sebagai DP dibayar dan langsung masuk ke antrian operasional.'
                    : 'Pesanan yang langsung dibayar akan otomatis masuk ke antrian kitchen atau barista.'
                  : orderType === 'pre_order'
                    ? 'Pilih bayar nanti jika pre-order ingin tetap melalui verifikasi dan pembayaran manual di antrian kasir.'
                    : 'Pilih bayar nanti jika pesanan tetap ingin menunggu verifikasi pembayaran di antrian kasir.'}
              </p>

              {orderType === 'pre_order' ? (
                <label className="mt-4 block text-sm font-medium text-[#6f7787]">
                  Alamat pemesan
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(event) => setAddress(sanitizeAddress(event.target.value))}
                    placeholder="Isi alamat lengkap pelanggan"
                    className="mt-2 w-full rounded-[18px] border border-[#dde3ee] bg-white px-4 py-3 text-sm text-[#17202f] outline-none transition focus:border-[#2f4f84]"
                  />
                </label>
              ) : null}
            </div>

            <div className="max-h-[420px] overflow-y-auto">
              {cartItems.length ? (
                cartItems.map((item) => (
                  <CartItemRow
                    key={item.menuId}
                    item={item}
                    onIncrease={handleIncreaseQty}
                    onDecrease={handleDecreaseQty}
                    disabled={isSubmittingOrder}
                  />
                ))
              ) : (
                <div className="px-5 py-16 text-center sm:px-6">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#edf4ff] text-[#2f4f84]">
                    <ShoppingBagIcon className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-lg font-semibold text-[#17202f]">Belum ada pesanan</p>
                  <p className="mt-2 text-sm text-[#6f7787]">
                    Tambahkan menu dari panel kiri untuk membuat pesanan manual.
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-[#edf1f6] px-5 py-5 sm:px-6">
              <div className="rounded-[24px] border border-[#dfe6f0] bg-[#fbfcfe] px-4 py-4">
                <div className="flex items-center justify-between text-sm text-[#6f7787]">
                  <span>Total item</span>
                  <span>{totalQuantity}</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm text-[#6f7787]">
                  <span>Subtotal</span>
                  <span>{formatKasirCurrency(subtotal)}</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm text-[#6f7787]">
                  <span>Diskon promo</span>
                  <span>{discountAmount ? `- ${formatKasirCurrency(discountAmount)}` : '-'}</span>
                </div>
                {orderType === 'pre_order' ? (
                  <div className="mt-3 flex items-center justify-between text-sm text-[#6f7787]">
                    <span>DP otomatis</span>
                    <span>{formatKasirCurrency(recommendedDownPayment)}</span>
                  </div>
                ) : null}
                <div className="mt-4 flex items-center justify-between border-t border-[#dfe6f0] pt-4">
                  <span className="text-[17px] font-semibold text-[#17202f]">Total</span>
                  <span className="text-[24px] font-bold text-[#17202f]">
                    {formatKasirCurrency(totalPrice)}
                  </span>
                </div>
              </div>

              {lastCreatedOrder ? (
                <div className="mt-4 rounded-[18px] border border-[#d8e6fb] bg-[#eef5ff] px-4 py-4 text-sm text-[#355e97]">
                  <p className="font-semibold">
                    {lastCreatedOrder.orderNumber} untuk {lastCreatedOrder.customerName} berhasil dibuat.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleOpenQueue}
                    className="mt-2 rounded-[14px]"
                  >
                    Buka antrian pesanan
                  </Button>
                </div>
              ) : null}

              {checkoutError ? (
                <div className="mt-4 rounded-[18px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-4 text-sm text-[#c24343]">
                  {checkoutError}
                </div>
              ) : null}

              <Button
                variant="primary"
                className="mt-5 min-h-14 w-full rounded-[18px] px-4 text-base font-semibold shadow-[0_16px_30px_rgba(47,79,132,0.22)]"
                onClick={handleCheckout}
                disabled={isSubmittingOrder || !cartItems.length}
              >
                {isSubmittingOrder
                  ? 'Membuat Pesanan...'
                  : isImmediatePayment
                    ? 'Buat & Bayar Pesanan'
                    : 'Check Out'}
              </Button>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}

export default CreatePesananKasirPage
