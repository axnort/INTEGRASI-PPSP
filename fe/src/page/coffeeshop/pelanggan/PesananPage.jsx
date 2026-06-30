import { useEffect, useMemo, useState } from 'react'
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiGift,
  FiMapPin,
  FiUser,
} from './components/CustomerIcons.jsx'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import CalendarFilter from './components/CustomerCalendarFilter'
import TopBarPelanggan from './components/TopBarPelanggan'
import {
  addToCart,
  buildCartItemPayload,
  buildCheckoutPayload,
  checkoutOrder,
  getCustomerPromos,
  startOrder,
  viewCart,
} from './services/orderService'
import {
  clearStoredCustomerOrderSession,
  getStoredCustomerOrderSession,
  persistCustomerOrderSession,
} from './services/customerOrderSession'
import {
  getStoredActiveCustomerCheckoutSession,
  persistCustomerCheckoutSession,
} from './services/customerCheckoutSession'
import {
  getCustomerOrderKey,
  getJenisPenjualanKey,
  getJenisPenjualanLabel,
  isJenisPenjualanPreOrder,
  normalizeCustomerOrderKey,
} from './utils/customerOrderHelpers'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`
const MINIMUM_PRE_ORDER_TOTAL = 200000
const PRE_ORDER_MIN_DAYS_AHEAD = 1
const PRE_ORDER_MAX_DAYS_AHEAD = 30
const normalizeOrderKey = (value) => normalizeCustomerOrderKey(value)
const normalizeDateInput = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? '').trim()) ? String(value).trim() : ''
const formatDateInputValue = (value) => {
  const date = new Date()

  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + value)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
const formatDateObjectToInputValue = (value) => {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return ''
  }

  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
const parseDateInputAsLocalDate = (value) => {
  const dateInputValue = normalizeDateInput(value)

  if (!dateInputValue) {
    return null
  }

  const [year, month, day] = dateInputValue.split('-').map(Number)

  return new Date(year, month - 1, day, 12, 0, 0, 0)
}
const resolveCheckoutDestination = (value) =>
  isJenisPenjualanPreOrder(value)
    ? '/pelanggan/status-pesanan-po'
    : '/pelanggan/pembayaran'
const buildPromoKey = (promo) =>
  `${String(promo?.jenis || 'bundling').trim()}:${String(promo?.id || '').trim()}`
const resolvePromoLabel = (promo) => promo?.title || promo?.namaPromo || ''

function OrderItemRow({ item }) {
  return (
    <div className="rounded-[16px] border border-[#e8edf5] bg-white p-3 shadow-[0_8px_20px_rgba(27,36,52,0.04)] sm:rounded-[20px] sm:p-4">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Title, Subtitle, Unit Price */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#162031] sm:text-base">{item.title}</p>
          <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.12em] text-[#8891a0] sm:text-xs">
            {item.subtitle || 'Menu'}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#265F9C] sm:text-sm">
            {formatCurrency(item.price)}
          </p>
        </div>

        {/* Right: Quantity selected and Total Price */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span className="inline-flex rounded-full bg-[#f7f9fc] border border-[#e8edf5] px-2.5 py-1 text-xs font-semibold text-[#265F9C]">
            {item.qty}x dipilih
          </span>
          <p className="text-xs font-bold text-[#162031] sm:text-sm">
            {formatCurrency(item.qty * item.price)}
          </p>
        </div>
      </div>
    </div>
  )
}

function PesananPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const alert = useAlert()
  const orderState =
    location.state && typeof location.state === 'object' && !Array.isArray(location.state)
      ? location.state
      : {}
  const resolvedTableNumber = Number(orderState.tableNumber ?? 0) || 0
  const resolvedOrderKey = getCustomerOrderKey({
    ...orderState,
    tableNumber: resolvedTableNumber,
  })
  const shouldShowBackButton = orderState.fromSummary === true
  const hasTableNumber = Number(resolvedTableNumber) > 0
  const contextLabel = hasTableNumber ? 'Meja' : 'Kode QR'
  const contextValue = hasTableNumber ? resolvedTableNumber : resolvedOrderKey || '-'
  const activeCheckoutSession = useMemo(
    () => getStoredActiveCustomerCheckoutSession(resolvedOrderKey),
    [resolvedOrderKey],
  )
  const [customerName, setCustomerName] = useState(orderState.customerName ?? '')
  const [orderType, setOrderType] = useState(() =>
    getJenisPenjualanKey(orderState),
  )
  const [preOrderAddress, setPreOrderAddress] = useState(
    orderState.address
    || orderState.alamatPembeli
    || orderState.ALAMAT_PEMBELI
    || '',
  )
  const [preOrderDate, setPreOrderDate] = useState(() =>
    normalizeDateInput(
      orderState.preOrderDate
      || orderState.tanggalPemesanan
      || orderState.TGL_PEMESANAN
      || orderState.submittedAt,
    ),
  )
  const [orderItems, setOrderItems] = useState(() => orderState.items ?? [])
  const [promoOptions, setPromoOptions] = useState(() =>
    Array.isArray(orderState.promoOptions) ? orderState.promoOptions : [],
  )
  const [selectedBundlingPromoKey, setSelectedBundlingPromoKey] = useState(() =>
      normalizeOrderKey(
        orderState.selectedBundlingPromoKey
        || (
          orderState.appliedPromo?.jenis === 'bundling'
          ? buildPromoKey(orderState.appliedPromo)
          : orderState.selectedPromoJenis === 'bundling'
            ? orderState.selectedPromoKey
            : ''
      ),
    ),
  )
  const [selectedDiskonPromoKey, setSelectedDiskonPromoKey] = useState(() =>
      normalizeOrderKey(
        orderState.selectedDiskonPromoKey
        || (
          orderState.appliedPromo?.jenis === 'diskon'
          ? buildPromoKey(orderState.appliedPromo)
          : orderState.selectedPromoJenis === 'diskon'
            ? orderState.selectedPromoKey
            : ''
      ),
    ),
  )
  const [customerSessionToken, setCustomerSessionToken] = useState(() => {
    const storedSession = getStoredCustomerOrderSession()
    const orderKey = resolvedOrderKey

    if (orderState.sessionToken) {
      return orderState.sessionToken
    }

    if (
      orderKey &&
      normalizeOrderKey(storedSession.orderKey || storedSession.tableNumber) === orderKey
    ) {
      return storedSession.sessionToken
    }

    return ''
  })
  const [isCartLoading, setIsCartLoading] = useState(Boolean(orderState.items?.length))
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isPromoLoading, setIsPromoLoading] = useState(false)
  const [cartError, setCartError] = useState('')
  const [promoError, setPromoError] = useState('')
  const isPreOrder = isJenisPenjualanPreOrder(orderType)
  const preOrderMinimumTotalHint =
    `Pre order bisa dipilih jika subtotal pesanan sebelum diskon minimal ${formatCurrency(MINIMUM_PRE_ORDER_TOTAL)}.`
  const minimumPreOrderDate = formatDateInputValue(PRE_ORDER_MIN_DAYS_AHEAD)
  const maximumPreOrderDate = formatDateInputValue(PRE_ORDER_MAX_DAYS_AHEAD)
  const preOrderDateHint =
    `Pemesanan dapat dilakukan maksimal H-1. Pilih tanggal pre order antara ${minimumPreOrderDate} sampai ${maximumPreOrderDate}.`
  const isPreOrderDateInAllowedRange =
    preOrderDate >= minimumPreOrderDate && preOrderDate <= maximumPreOrderDate
  const orderTypeLabel = getJenisPenjualanLabel(orderType)
  const isCustomerNameValid = Boolean(customerName.trim())
  const isPreOrderAddressValid = !isPreOrder || Boolean(preOrderAddress.trim())
  const isPreOrderDateValid = !isPreOrder || (Boolean(preOrderDate) && isPreOrderDateInAllowedRange)
  const isCheckoutFormValid = isCustomerNameValid && isPreOrderAddressValid && isPreOrderDateValid
  const clearCheckoutValidationError = () => {
    if (
      cartError === 'Isi nama pelanggan terlebih dahulu.'
      || cartError === 'Isi alamat untuk pre order terlebih dahulu.'
      || cartError === 'Pilih tanggal pre order terlebih dahulu.'
      || cartError === preOrderMinimumTotalHint
      || cartError === preOrderDateHint
    ) {
      setCartError('')
    }
  }

  const totalQuantity = orderItems.reduce((sum, item) => sum + item.qty, 0)
  const subtotal = orderItems.reduce((sum, item) => sum + item.qty * item.price, 0)
  const bundlingPromoOptions = useMemo(
    () => promoOptions.filter((promo) => promo.jenis === 'bundling'),
    [promoOptions],
  )
  const diskonPromoOptions = useMemo(
    () => promoOptions.filter((promo) => promo.jenis === 'diskon'),
    [promoOptions],
  )
  const activeBundlingPromo = useMemo(
    () =>
      bundlingPromoOptions.find(
        (promo) => buildPromoKey(promo) === selectedBundlingPromoKey && promo.eligible,
      ) || null,
    [bundlingPromoOptions, selectedBundlingPromoKey],
  )
  const activeDiskonPromo = useMemo(
    () =>
      diskonPromoOptions.find(
        (promo) => buildPromoKey(promo) === selectedDiskonPromoKey && promo.eligible,
      ) || null,
    [diskonPromoOptions, selectedDiskonPromoKey],
  )
  const activePromo = activeDiskonPromo || activeBundlingPromo
  const selectedPromoLabel = resolvePromoLabel(activePromo)
  const discountAmount = activePromo?.discountAmount ?? 0
  const totalPrice = Math.max(0, subtotal - discountAmount)
  const canChoosePreOrder = subtotal >= MINIMUM_PRE_ORDER_TOTAL
  const automaticDownPayment = isPreOrder ? totalPrice / 2 : 0

  const buildOrderPageState = (sessionTokenValue = customerSessionToken) => ({
    ...orderState,
    customerName,
    orderType,
    orderTypeLabel,
    address: preOrderAddress,
    preOrderDate,
    items: orderItems,
    promoOptions,
    subtotal,
    discountAmount,
    totalPrice,
    totalQuantity,
    selectedBundlingPromoKey:
      activeBundlingPromo ? buildPromoKey(activeBundlingPromo) : (orderState.selectedBundlingPromoKey || ''),
    selectedDiskonPromoKey,
    selectedPromoKey: activePromo ? buildPromoKey(activePromo) : (orderState.selectedPromoKey || ''),
    selectedPromoJenis: activePromo?.jenis || orderState.selectedPromoJenis || '',
    selectedPromoLabel: selectedPromoLabel || orderState.selectedPromoLabel || '',
    appliedPromo: activePromo || null,
    sessionToken: sessionTokenValue || customerSessionToken,
    orderKey: resolvedOrderKey,
    accessCode: normalizeOrderKey(orderState.accessCode || resolvedOrderKey),
    tableNumber: resolvedTableNumber,
  })

  const persistOrderSession = (nextSessionToken, nextTableNumber = resolvedOrderKey) => {
    const orderKey = normalizeOrderKey(nextTableNumber)

    if (!nextSessionToken) {
      setCustomerSessionToken('')

      if (orderKey) {
        clearStoredCustomerOrderSession()
      }

      return ''
    }

    persistCustomerOrderSession({
      sessionToken: nextSessionToken,
      orderKey,
    })
    setCustomerSessionToken(nextSessionToken)

    return nextSessionToken
  }

  const applyPromoSnapshot = (promoData) => {
    const nextPromos = promoData?.promos ?? []

    setPromoOptions(nextPromos)
    setSelectedBundlingPromoKey((currentKey) => {
      if (!currentKey) {
        return ''
      }

      return nextPromos.some(
        (promo) =>
          promo.jenis === 'bundling'
          && buildPromoKey(promo) === currentKey
          && promo.eligible,
      )
        ? currentKey
        : ''
    })
    setSelectedDiskonPromoKey((currentKey) => {
      if (!currentKey) {
        return ''
      }

      return nextPromos.some(
        (promo) =>
          promo.jenis === 'diskon'
          && buildPromoKey(promo) === currentKey
          && promo.eligible,
      )
        ? currentKey
        : ''
    })
  }

  const syncPromoData = async (sessionTokenToUse) => {
    if (!sessionTokenToUse) {
      setPromoOptions([])
      setSelectedBundlingPromoKey('')
      setSelectedDiskonPromoKey('')
      setPromoError('')
      setIsPromoLoading(false)
      return
    }

    setIsPromoLoading(true)
    setPromoError('')

    try {
      const promoData = await getCustomerPromos(sessionTokenToUse)

      persistOrderSession(promoData.sessionToken || sessionTokenToUse, resolvedOrderKey)
      applyPromoSnapshot(promoData)
    } catch (error) {
      setPromoOptions([])
      setSelectedBundlingPromoKey('')
      setSelectedDiskonPromoKey('')
      setPromoError(error?.message || 'Promo pelanggan belum bisa dimuat.')
    } finally {
      setIsPromoLoading(false)
    }
  }

  const syncItemsToCart = async (itemsToSync, sessionTokenToUse) => {
    if (!sessionTokenToUse || !itemsToSync?.length) {
      return
    }

    for (const item of itemsToSync) {
      const quantity = Math.max(0, Number(item?.qty ?? 0))

      for (let index = 0; index < quantity; index += 1) {
        await addToCart(
          buildCartItemPayload(item.id, 1, {
            tableNumber: resolvedTableNumber,
          }),
          sessionTokenToUse,
        )
      }
    }
  }

  const ensureCustomerSession = async () => {
    if (customerSessionToken) {
      return customerSessionToken
    }

    const orderData = await startOrder(resolvedOrderKey)
    const nextSessionToken = persistOrderSession(
      orderData.sessionToken,
      resolvedOrderKey,
    )

    if (nextSessionToken && !orderData.cartItems?.length && orderItems.length) {
      await syncItemsToCart(orderItems, nextSessionToken)

      const refreshedCart = await viewCart(nextSessionToken, resolvedTableNumber)

      persistOrderSession(refreshedCart.sessionToken || nextSessionToken, resolvedOrderKey)
      setOrderItems(refreshedCart.cartItems)
      await syncPromoData(nextSessionToken)
    } else if (orderData.cartItems?.length) {
      setOrderItems(orderData.cartItems)
    }

    return nextSessionToken
  }

  useEffect(() => {
    if (!activeCheckoutSession) {
      return
    }

    navigate(resolveCheckoutDestination(activeCheckoutSession.orderType), {
      replace: true,
      state: activeCheckoutSession,
    })
  }, [activeCheckoutSession, navigate])

  useEffect(() => {
    if (activeCheckoutSession) {
      return
    }

    if (!customerSessionToken) {
      setPromoOptions([])
      setSelectedBundlingPromoKey('')
      setSelectedDiskonPromoKey('')
      setPromoError('')
      setIsPromoLoading(false)
      return
    }

    syncPromoData(customerSessionToken)
  }, [activeCheckoutSession, customerSessionToken])

  useEffect(() => {
    if (activeCheckoutSession) {
      setIsCartLoading(false)
      setCartError('')
      return undefined
    }

    let isCancelled = false
    const storedSession = getStoredCustomerOrderSession()
    const orderKey = resolvedOrderKey
    const sessionTokenForTable =
      orderState.sessionToken ||
      (normalizeOrderKey(storedSession.orderKey || storedSession.tableNumber) === orderKey
        ? storedSession.sessionToken
        : '')

    if (storedSession.sessionToken && !sessionTokenForTable && orderKey) {
      clearStoredCustomerOrderSession()
    }

    if (!resolvedOrderKey) {
      setIsCartLoading(false)
      return () => {
        isCancelled = true
      }
    }

    setIsCartLoading(true)
    setCartError('')

    const bootstrapCart = async () => {
      try {
        let activeSessionToken = sessionTokenForTable

        if (!activeSessionToken) {
          const orderData = await startOrder(resolvedOrderKey)

          if (isCancelled) return

          activeSessionToken = persistOrderSession(
            orderData.sessionToken,
            resolvedOrderKey,
          )

          if (orderData.cartItems?.length) {
            setOrderItems(orderData.cartItems)
            return
          }
        } else {
          persistOrderSession(activeSessionToken, resolvedOrderKey)
        }

        if (!activeSessionToken) {
          return
        }

        const cartData = await viewCart(activeSessionToken, resolvedTableNumber)

        if (isCancelled) return

        const nextSessionToken = persistOrderSession(
          cartData.sessionToken || activeSessionToken,
          resolvedOrderKey,
        )

        if (cartData.cartItems.length) {
          setOrderItems(cartData.cartItems)
          return
        }

        if (orderState.items?.length) {
          await syncItemsToCart(orderState.items, nextSessionToken)

          if (isCancelled) return

          const refreshedCart = await viewCart(nextSessionToken, resolvedTableNumber)

          if (isCancelled) return

          persistOrderSession(refreshedCart.sessionToken || nextSessionToken, resolvedOrderKey)
          setOrderItems(refreshedCart.cartItems)
          await syncPromoData(nextSessionToken)
        } else {
          setOrderItems([])
        }
      } catch (error) {
        if (isCancelled) return

        setCartError(error?.message || 'Gagal memuat keranjang pesanan.')
      } finally {
        if (!isCancelled) {
          setIsCartLoading(false)
        }
      }
    }

    bootstrapCart()

    return () => {
      isCancelled = true
    }
  }, [
    activeCheckoutSession,
    orderState.sessionToken,
    orderState.tableNumber,
    orderState.orderKey,
    orderState.accessCode,
    resolvedOrderKey,
    resolvedTableNumber,
  ])

  const handlePayAtCashier = async () => {
    if (!orderItems.length || isCheckingOut) return

    const resolvedCustomerName = customerName.trim()
    const resolvedOrderType = getJenisPenjualanKey(orderType)
    const resolvedOrderTypeLabel = getJenisPenjualanLabel(orderType)
    const resolvedPreOrderAddress = preOrderAddress.trim()
    const resolvedPreOrderDate = normalizeDateInput(preOrderDate)
    const resolvedDownPayment = resolvedOrderType === 'pre_order' ? automaticDownPayment : 0

    if (!resolvedCustomerName) {
      const message = 'Isi nama pelanggan terlebih dahulu.'

      setCartError(message)
      alert.error(message)
      return
    }

    if (resolvedOrderType === 'pre_order' && !resolvedPreOrderAddress) {
      const message = 'Isi alamat untuk pre order terlebih dahulu.'

      setCartError(message)
      alert.error(message)
      return
    }

    if (resolvedOrderType === 'pre_order' && !canChoosePreOrder) {
      setCartError(preOrderMinimumTotalHint)
      alert.error(preOrderMinimumTotalHint)
      return
    }

    if (resolvedOrderType === 'pre_order' && !resolvedPreOrderDate) {
      const message = 'Pilih tanggal pre order terlebih dahulu.'

      setCartError(message)
      alert.error(message)
      return
    }

    if (resolvedOrderType === 'pre_order' && !isPreOrderDateInAllowedRange) {
      setCartError(preOrderDateHint)
      alert.error(preOrderDateHint)
      return
    }

    setIsCheckingOut(true)
    setCartError('')

    try {
      const sessionTokenForRequest = await ensureCustomerSession()
      const { outletName: _outletName, ...basePaymentState } = orderState
      const checkoutData = await checkoutOrder(
        buildCheckoutPayload({
          customerName: resolvedCustomerName,
          paymentMethod: 'Bayar di Kasir',
          orderType: resolvedOrderType,
          address: resolvedPreOrderAddress,
          scheduledDate: resolvedPreOrderDate,
          downPayment: resolvedDownPayment,
          promoId: activePromo?.id,
          promoJenis: activePromo?.jenis,
        }),
        sessionTokenForRequest,
      )

      persistOrderSession(
        checkoutData.sessionToken || sessionTokenForRequest,
        resolvedOrderKey,
      )

      const nextPaymentState = {
        ...basePaymentState,
        transactionId: checkoutData.transactionId || orderState.transactionId,
        statusPenjualan: checkoutData.statusPenjualan || 'belum_dibayar',
        orderNumber:
          checkoutData.transactionId || checkoutData.orderNumber || orderState.orderNumber,
        openHours: checkoutData.openHours || orderState.openHours,
        tableNumber: checkoutData.tableNumber || resolvedTableNumber,
        orderKey: resolvedOrderKey,
        accessCode: orderState.accessCode || resolvedOrderKey,
        submittedAt:
          checkoutData.submittedAt
          || (resolvedOrderType === 'pre_order' ? resolvedPreOrderDate : orderState.submittedAt),
        customerName: checkoutData.customerName || resolvedCustomerName,
        orderType: checkoutData.orderType || resolvedOrderType,
        orderTypeLabel: checkoutData.orderTypeLabel || resolvedOrderTypeLabel,
        address: checkoutData.address || resolvedPreOrderAddress,
        preOrderDate: checkoutData.submittedAt || resolvedPreOrderDate,
        downPayment:
          checkoutData.downPayment || (resolvedOrderType === 'pre_order' ? resolvedDownPayment : 0),
        items: checkoutData.items?.length ? checkoutData.items : orderItems,
        subtotal: checkoutData.subtotal ?? subtotal,
        discountAmount: checkoutData.discountAmount ?? discountAmount,
        selectedBundlingPromoKey: activeBundlingPromo ? buildPromoKey(activeBundlingPromo) : '',
        selectedDiskonPromoKey: activeDiskonPromo ? buildPromoKey(activeDiskonPromo) : '',
        selectedPromoKey: activePromo ? buildPromoKey(activePromo) : '',
        selectedPromoLabel: resolvePromoLabel(checkoutData.appliedPromo || activePromo),
        appliedPromo: checkoutData.appliedPromo || activePromo,
        totalPrice: checkoutData.totalPrice ?? totalPrice,
        totalQuantity: checkoutData.totalQuantity ?? totalQuantity,
        paymentMethod: checkoutData.paymentMethod || 'Bayar di Kasir',
        sessionToken: checkoutData.sessionToken || sessionTokenForRequest,
      }

      persistCustomerCheckoutSession(nextPaymentState)
      navigate(resolveCheckoutDestination(resolvedOrderType), {
        state: nextPaymentState,
      })
    } catch (error) {
      const message = error?.message || 'Gagal checkout pesanan.'

      setCartError(message)
      alert.error(message)
    } finally {
      setIsCheckingOut(false)
    }
  }

  const handleBackToSummary = () => {
    navigate('/pelanggan/keranjang', {
      state: {
        ...orderState,
        orderKey: resolvedOrderKey,
        accessCode: orderState.accessCode || resolvedOrderKey,
      },
    })
  }

  const handleOpenDiscountSelection = async () => {
    try {
      const sessionTokenForRequest = await ensureCustomerSession()

      navigate('/pelanggan/pilih-diskon', {
        state: buildOrderPageState(sessionTokenForRequest),
      })
    } catch (error) {
      alert.error(error?.message || 'Halaman diskon belum bisa dibuka.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#162031]">
      <div className="w-full overflow-hidden border-b border-[#eef1f5] bg-white shadow-[0_10px_24px_rgba(27,36,52,0.05)]">
        <div className="mx-auto w-full max-w-[1180px] px-3 sm:px-5 lg:px-6">
          <TopBarPelanggan
            title="Bop's Coffee & Eatery"
            subtitle=""
            badge="B"
            action={
              shouldShowBackButton ? (
                <button
                  type="button"
                  onClick={handleBackToSummary}
                  className="inline-flex items-center gap-2 rounded-[16px] border border-[#d7e0ee] bg-white px-4 py-2.5 text-sm font-semibold text-[#2f4f84] transition hover:border-[#afc2e1] hover:bg-[#f7fbff]"
                >
                  <FiArrowLeft className="h-4 w-4" />
                  <span>Kembali</span>
                </button>
              ) : null
            }
            className="border-b-0 px-0 md:px-0"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col px-3 py-3 pb-28 sm:px-5 sm:py-5 sm:pb-36 lg:px-6 lg:py-6 lg:pb-40">
        <div className="mt-3 grid flex-1 gap-4 sm:mt-4 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-5">
          <main className="min-w-0 space-y-4">
            <section className="rounded-[24px] border border-[#eef1f5] bg-white p-4 shadow-[0_18px_44px_rgba(27,36,52,0.07)] sm:rounded-[28px] sm:p-5 lg:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#7f8795]">
                      Ringkasan Pesanan
                    </p>
                    {hasTableNumber ? (
                      <h2 className="mt-2 text-[24px] font-bold leading-tight text-[#162031] sm:text-[32px]">
                        Meja {resolvedTableNumber}
                      </h2>
                    ) : (
                      <h2 className="mt-2 text-[24px] font-bold leading-tight text-[#162031] sm:text-[32px]">
                        Review Pesanan
                      </h2>
                    )}
                    <p className="mt-2 max-w-[520px] text-sm leading-6 text-[#7f8795]">
                      Isi data checkout lalu review pesanan sebelum lanjut ke proses bayar di
                      kasir. Perubahan item dilakukan dari halaman ringkasan.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[260px] lg:grid-cols-1">
                  <div className="rounded-[18px] bg-[#f7f9fc] px-3.5 py-3.5">
                    <div className="flex items-center gap-2 text-sm text-[#7f8795]">
                      <FiClock className="h-4 w-4 text-[#2f4f84]" />
                      <span>Checkout dibuat</span>
                    </div>
                    <p className="mt-2 text-base font-semibold text-[#162031]">
                      {orderState.submittedAt}
                    </p>
                  </div>

                  <div className="rounded-[18px] bg-[#edf4ff] px-3.5 py-3.5">
                    <div className="flex items-center gap-2 text-sm text-[#5f6b7b]">
                      <FiCheckCircle className="h-4 w-4 text-[#2f4f84]" />
                      <span>Kode pesanan</span>
                    </div>
                    <p className="mt-2 text-base font-semibold text-[#162031]">
                      {orderState.transactionId || orderState.orderNumber || '-'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px]">
                <label className="rounded-[18px] border border-[#e6ebf2] bg-[#fbfcfe] px-3.5 py-3.5 sm:px-4 sm:py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                    <FiUser className="h-4 w-4 text-[#2f4f84]" />
                    <span>Nama pelanggan</span>
                    <span className="text-base font-semibold leading-none text-[#d94a4a]">*</span>
                  </div>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value)
                      clearCheckoutValidationError()
                    }}
                    placeholder="Isi nama pelanggan"
                    className="mt-2.5 w-full bg-transparent text-[15px] font-semibold text-[#162031] outline-none placeholder:text-[#a0a8b6] sm:text-base"
                  />
                </label>

                <div className="rounded-[18px] border border-[#e6ebf2] bg-[#fbfcfe] px-3.5 py-3.5 sm:px-4 sm:py-4">
                  <p className="text-sm font-medium text-[#6f7787]">Total menu</p>
                  <p className="mt-2 text-[24px] font-bold leading-none text-[#162031] sm:text-[28px]">
                    {totalQuantity}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-[20px] border border-[#e6ebf2] bg-[#fbfcfe] px-3.5 py-3.5 sm:px-4 sm:py-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#6f7787]">Jenis pesanan</p>
                    <p className="mt-1 text-sm leading-6 text-[#7f8795]">
                      Pilih dine in untuk makan di tempat atau pre order jika ingin isi alamat
                      dan DP.
                    </p>
                  </div>
                  <span className="inline-flex w-fit rounded-full bg-[#edf4ff] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#2f4f84]">
                    {orderTypeLabel}
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOrderType('dine_in')
                      clearCheckoutValidationError()
                    }}
                    className={`rounded-[16px] border px-3.5 py-3.5 text-left transition sm:px-4 sm:py-4 ${
                      !isPreOrder
                        ? 'border-[#2f4f84] bg-[#edf4ff]'
                        : 'border-[#e6ebf2] bg-white hover:bg-[#f8fbff]'
                    }`}
                  >
                    <p className="text-[15px] font-semibold text-[#162031] sm:text-base">Dine In</p>
                    <p className="mt-1.5 text-sm leading-6 text-[#7f8795]">
                      Pesanan disiapkan untuk makan di tempat.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!canChoosePreOrder) {
                        setCartError(preOrderMinimumTotalHint)
                        alert.error(preOrderMinimumTotalHint)
                        return
                      }

                      setOrderType('pre_order')
                      clearCheckoutValidationError()
                    }}
                    className={`rounded-[16px] border px-3.5 py-3.5 text-left transition sm:px-4 sm:py-4 ${
                      isPreOrder
                        ? 'border-[#2f4f84] bg-[#edf4ff]'
                        : 'border-[#e6ebf2] bg-white hover:bg-[#f8fbff]'
                    }`}
                  >
                    <p className="text-[15px] font-semibold text-[#162031] sm:text-base">Pre-Order</p>
                    <p className="mt-1.5 text-sm leading-6 text-[#7f8795]">
                      Tambahkan alamat pemesan. DP akan dihitung otomatis 50% dari total pesanan.
                      Minimal subtotal sebelum diskon {formatCurrency(MINIMUM_PRE_ORDER_TOTAL)}.
                    </p>
                  </button>
                </div>

                {!canChoosePreOrder ? (
                  <div className="mt-3 rounded-[16px] border border-[#f3d9bf] bg-[#fff8ee] px-3.5 py-3 text-sm leading-6 text-[#9a622a]">
                    {preOrderMinimumTotalHint}
                  </div>
                ) : null}

                {isPreOrder ? (
                  <div className="mt-3 grid gap-3">
                    <label className="rounded-[16px] border border-[#e6ebf2] bg-white px-3.5 py-3.5 sm:px-4 sm:py-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                        <FiClock className="h-4 w-4 text-[#2f4f84]" />
                        <span>Tanggal pre order</span>
                        <span className="text-base font-semibold leading-none text-[#d94a4a]">*</span>
                      </div>
                      <div className="mt-3">
                        <CalendarFilter
                          date={parseDateInputAsLocalDate(preOrderDate)}
                          onDateChange={(nextDate) => {
                            setPreOrderDate(formatDateObjectToInputValue(nextDate))
                            clearCheckoutValidationError()
                          }}
                          minDate={parseDateInputAsLocalDate(minimumPreOrderDate)}
                          maxDate={parseDateInputAsLocalDate(maximumPreOrderDate)}
                          locale="id-ID"
                          placeholder="Pilih tanggal pre order"
                          fullWidth
                          compact
                          inputWrapperClassName="rounded-[16px] border-[#dbe3ef] bg-[#f7f9fc]"
                          buttonClassName="px-3 py-2.5 text-sm font-semibold text-[#162031] sm:px-4 sm:py-3 sm:text-base"
                          valueButtonClassName="text-[#162031]"
                          toggleButtonClassName="px-3 py-2.5 text-[#162031] sm:px-4 sm:py-3"
                        />
                      </div>
                      <p className="mt-3 text-xs leading-5 text-[#7f8795]">
                        {preOrderDateHint}
                      </p>
                    </label>

                    <label className="rounded-[16px] border border-[#e6ebf2] bg-white px-3.5 py-3.5 sm:px-4 sm:py-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                        <FiMapPin className="h-4 w-4 text-[#2f4f84]" />
                        <span>Alamat pemesan</span>
                        <span className="text-base font-semibold leading-none text-[#d94a4a]">*</span>
                      </div>
                      <textarea
                        rows={3}
                        value={preOrderAddress}
                        onChange={(event) => {
                          setPreOrderAddress(event.target.value)
                          clearCheckoutValidationError()
                        }}
                        placeholder="Isi alamat lengkap untuk pre order"
                        className="mt-3 w-full resize-none bg-transparent text-[15px] font-semibold text-[#162031] outline-none placeholder:text-[#a0a8b6] sm:text-base"
                      />
                    </label>

                    <label className="rounded-[16px] border border-[#e6ebf2] bg-white px-3.5 py-3.5 sm:px-4 sm:py-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                        <FiCreditCard className="h-4 w-4 text-[#2f4f84]" />
                        <span>DP Otomatis</span>
                      </div>
                      <div className="mt-3 rounded-[14px] bg-[#f7f9fc] px-3.5 py-3">
                        <p className="text-[20px] font-bold leading-none text-[#162031]">
                          {formatCurrency(automaticDownPayment)}
                        </p>
                        <p className="mt-2 text-xs leading-5 text-[#7f8795]">
                          DP dihitung otomatis 50% dari total pembayaran saat ini.
                        </p>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-[#7f8795]">
                        Nominal ini akan ikut berubah otomatis jika item pesanan atau promo berubah.
                      </p>
                    </label>
                  </div>
                ) : (
                  <div className="mt-3 rounded-[16px] border border-[#dbe6f6] bg-[#f6faff] px-3.5 py-3 text-sm leading-6 text-[#4e6487]">
                    Pesanan akan diproses sebagai makan di tempat. Alamat dan DP tidak diperlukan.
                  </div>
                )}
              </div>

              {cartError ? (
                <div className="mt-6 rounded-[22px] border border-[#f3d4d4] bg-[#fff6f6] px-4 py-4 text-sm text-[#b44a4a]">
                  {cartError}
                </div>
              ) : null}

              {promoError ? (
                <div className="mt-6 rounded-[22px] border border-[#f3d9bf] bg-[#fff8ee] px-4 py-4 text-sm text-[#9a622a]">
                  {promoError}
                </div>
              ) : null}

              {isCartLoading ? (
                <div className="mt-6 rounded-[22px] border border-[#dbe6f6] bg-[#f6faff] px-4 py-4 text-sm font-medium text-[#2f4f84]">
                  Memuat data keranjang dari server...
                </div>
              ) : null}
            </section>

            <section className="rounded-[24px] border border-[#eef1f5] bg-white p-4 shadow-[0_18px_44px_rgba(27,36,52,0.07)] sm:rounded-[28px] sm:p-5 lg:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[20px] font-bold text-[#162031] sm:text-[22px]">Pesanan Saat Ini</p>
                  <p className="mt-1 text-sm text-[#7f8795]">
                    Jumlah item sudah dikunci di tahap checkout. Kembali ke ringkasan jika ingin
                    menambah atau mengurangi pesanan.
                  </p>
                </div>
                <span className="inline-flex w-fit rounded-full bg-[#edf4ff] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#2f4f84]">
                  {totalQuantity} item
                </span>
              </div>

              {orderItems.length ? (
                <div className={`mt-4 space-y-2.5 ${orderItems.length > 4 ? 'max-h-[300px] overflow-y-auto pr-1.5 sm:max-h-[380px]' : ''}`}>
                  {orderItems.map((item) => (
                    <OrderItemRow key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-[24px] border border-dashed border-[#d7deeb] bg-[#fbfcfe] px-4 py-12 text-center">
                  <p className="text-lg font-semibold text-[#162031]">Belum ada menu dipesan</p>
                  <p className="mt-2 text-sm leading-6 text-[#7f8795]">
                    Kembali ke halaman pilih menu untuk menambahkan pesanan terlebih dahulu.
                  </p>
                </div>
              )}
            </section>
          </main>

          <aside className="min-w-0 space-y-4 xl:sticky xl:top-4 xl:self-start">
            <section className="rounded-[24px] border border-[#eef1f5] bg-white p-4 shadow-[0_18px_44px_rgba(27,36,52,0.07)] sm:rounded-[28px] sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[19px] font-bold text-[#162031] sm:text-[21px]">Diskon Pembayaran</p>
                  <p className="mt-1 text-sm text-[#7f8795]">
                    Diskon baru dipilih di tahap ini. Promo bundling dari halaman menu tetap aktif jika tidak diganti.
                  </p>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#fef4e8] text-[#c27b28]">
                  <FiGift className="h-5 w-5" />
                </div>
              </div>

              {activeBundlingPromo ? (
                <div className="mt-4 rounded-[18px] border border-[#dbe6f6] bg-[#f6faff] px-3.5 py-3.5">
                  <p className="text-sm font-semibold text-[#2f4f84]">
                    Bundling dari pilih menu aktif
                  </p>
                  <p className="mt-2 text-sm text-[#5f6b7b]">
                    {resolvePromoLabel(activeBundlingPromo)} akan dipakai jika Anda tidak memilih diskon di bawah.
                  </p>
                </div>
              ) : null}

              {isPromoLoading ? (
                <div className="mt-4 rounded-[18px] border border-[#dbe6f6] bg-[#f6faff] px-3.5 py-3.5 text-sm font-medium text-[#2f4f84]">
                  Memuat promo terbaru dari server...
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {activeDiskonPromo ? (
                    <div className="rounded-[18px] border border-[#dbe6f6] bg-[#f6faff] px-3.5 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#162031]">
                            {activeDiskonPromo.title || 'Diskon pelanggan'}
                          </p>
                          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#7f8795]">
                            PROMO DISKON
                          </p>
                          <p className="mt-3 text-sm leading-6 text-[#5f6b7b]">
                            {activeDiskonPromo.description || 'Diskon aktif untuk checkout Anda.'}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-[#2f4f84]">
                          Hemat {formatCurrency(activeDiskonPromo.discountAmount || 0)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[18px] border border-dashed border-[#d8dde6] bg-[#fbfcfe] px-3.5 py-4">
                      <p className="text-sm font-semibold text-[#162031]">Belum ada diskon dipilih</p>
                      <p className="mt-2 text-sm leading-6 text-[#7f8795]">
                        Buka halaman pilih diskon untuk melihat seluruh promo diskon yang tersedia.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      type="button"
                      onClick={handleOpenDiscountSelection}
                      disabled={isPromoLoading || isCheckingOut}
                      className="justify-center rounded-[14px] px-4 py-2.5 text-sm sm:flex-1"
                    >
                      {activeDiskonPromo ? 'Ganti Diskon' : 'Tambah Diskon'}
                    </Button>

                    {activeDiskonPromo ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSelectedDiskonPromoKey('')}
                        disabled={isPromoLoading || isCheckingOut}
                        className="justify-center rounded-[14px] px-4 py-2.5 text-sm sm:flex-1"
                      >
                        Hapus Diskon
                      </Button>
                    ) : null}
                  </div>

                  {!diskonPromoOptions.length ? (
                    <div className="rounded-[16px] border border-dashed border-[#d8dde6] bg-[#fbfcfe] px-3.5 py-3 text-sm leading-6 text-[#7f8795]">
                      Belum ada diskon aktif. Lanjutkan checkout tanpa diskon atau tunggu promo terbaru dari backend.
                    </div>
                  ) : null}
                </div>
              )}
            </section>

            <section className="rounded-[24px] border border-[#eef1f5] bg-white p-4 shadow-[0_18px_44px_rgba(27,36,52,0.07)] sm:rounded-[28px] sm:p-5">
              <div className="rounded-[18px] border border-[#e6edf6] bg-white px-4 py-4 shadow-[0_10px_24px_rgba(27,36,52,0.05)]">
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#6f7b8c]">
                  Ringkasan Pembayaran
                </p>
                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Promo</span>
                    <span>{discountAmount ? `- ${formatCurrency(discountAmount)}` : '-'}</span>
                  </div>
                  {discountAmount > 0 ? (
                    <div className="rounded-[16px] bg-[#f7f9fc] px-3 py-3 text-xs font-medium text-[#2f4f84]">
                      Promo aktif: {selectedPromoLabel || 'Promo pelanggan'}
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between border-t border-[#e6edf6] pt-3 text-base font-semibold text-[#162031]">
                    <span>Total Bayar</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-[18px] bg-[#f7f9fc] px-3.5 py-3.5">
                <p className="text-sm font-medium text-[#6f7787]">Jenis pesanan</p>
                <p className="mt-2 text-lg font-semibold text-[#162031]">{orderTypeLabel}</p>
                {isPreOrder ? (
                  <>
                    <p className="mt-3 text-sm font-medium text-[#6f7787]">Tanggal pre order</p>
                    <p className="mt-1 text-sm leading-6 text-[#162031]">
                      {preOrderDate || '-'}
                    </p>
                    <p className="mt-3 text-sm font-medium text-[#6f7787]">Alamat pemesan</p>
                    <p className="mt-1 text-sm leading-6 text-[#162031]">
                      {preOrderAddress.trim() || '-'}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-sm text-[#6f7787]">
                      <span>DP</span>
                      <span className="font-semibold text-[#162031]">
                        {formatCurrency(automaticDownPayment)}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-sm leading-6 text-[#7f8795]">
                    Pesanan disiapkan untuk makan di tempat.
                  </p>
                )}
              </div>

              {!isPreOrder && (
                <div className="mt-4 rounded-[18px] bg-[#f7f9fc] px-3.5 py-3.5">
                  <p className="text-sm font-medium text-[#6f7787]">Metode pembayaran</p>
                  <p className="mt-2 text-lg font-semibold text-[#162031]">Bayar di Kasir</p>
                  <p className="mt-2 text-sm leading-6 text-[#7f8795]">
                    Tunjukkan {contextLabel.toLowerCase()} dan nama pelanggan ke kasir saat melakukan pembayaran.
                  </p>
                </div>
              )}
            </section>
          </aside>
        </div>
        <div className="h-28 w-full xl:hidden" />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e7edf5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1180px] px-3 py-2.5 sm:px-5 sm:py-3 lg:px-6">
          <div className="flex items-center justify-between gap-3 rounded-[20px] border border-[#e9eef5] bg-white px-3.5 py-3 shadow-[0_-8px_24px_rgba(27,36,52,0.07)] sm:px-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#6f7787] sm:text-sm">Total Pembayaran</p>
              <p className="mt-1 truncate text-[18px] font-bold leading-none text-[#162031] sm:text-[21px]">
                {formatCurrency(totalPrice)}
              </p>
            </div>

            <Button
              onClick={handlePayAtCashier}
              disabled={
                !orderItems.length
                || !isCheckoutFormValid
                || isCartLoading
                || isCheckingOut
              }
              className="shrink-0 rounded-[14px] px-4 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-3 sm:text-sm"
            >
              {isCheckingOut
                ? (isPreOrder ? 'Memproses Pre-Order...' : 'Memproses Checkout...')
                : (isPreOrder ? 'Checkout Pre-Order' : 'Bayar di Kasir')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PesananPage
