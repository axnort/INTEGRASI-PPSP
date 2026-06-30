import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import SearchBar from '../../../components/ui/SearchBar.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import FilterField from './components/FilterField'
import { FiShoppingCart } from './components/CustomerIcons.jsx'
import TopBarPelanggan from './components/TopBarPelanggan'
import CustomerPromoCard from './components/CustomerPromoCard'
import MenuCardPelanggan from './components/MenuCardPelanggan'
import {
  addToCart,
  buildCartItemPayload,
  deleteFromCart,
  getCustomerPromos,
  startOrder,
  updateCartItem,
  viewCart,
} from './services/orderService'
import {
  clearStoredCustomerOrderDraft,
  getStoredCustomerOrderDraft,
  clearStoredCustomerOrderSession,
  getStoredCustomerOrderSession,
  persistCustomerOrderDraft,
  persistCustomerOrderSession,
} from './services/customerOrderSession'
import {
  getStoredActiveCustomerCheckoutSession,
  getStoredCompletedCustomerCheckoutSession,
} from './services/customerCheckoutSession'
import {
  getCustomerOrderKey,
  normalizeCustomerOrderKey,
} from './utils/customerOrderHelpers'

const resolveStockAvailable = (item) => {
  const resolvedValue = item?.stockAvailable

  if (resolvedValue === undefined || resolvedValue === null || `${resolvedValue}`.trim() === '') {
    return null
  }

  const parsedValue = Number(resolvedValue)
  return Number.isFinite(parsedValue) ? Math.max(0, parsedValue) : null
}

const buildStockAlertMessage = (item, stockAvailable = resolveStockAvailable(item)) => {
  const menuName = item?.name || item?.title || 'Menu ini'

  if (stockAvailable !== null && stockAvailable <= 0) {
    return `Menu "${menuName}" sedang habis dan tidak bisa dimasukkan ke keranjang.`
  }

  if (stockAvailable !== null) {
    return `Stok menu "${menuName}" tinggal ${stockAvailable}.`
  }

  return `Menu "${menuName}" tidak bisa dimasukkan ke keranjang saat ini.`
}

const extractStockAvailableFromError = (error) => {
  const stockValue = error?.data?.data?.stok_tersedia
  const parsedValue = Number(stockValue)

  return Number.isFinite(parsedValue) ? Math.max(0, parsedValue) : null
}

const resolveCartMutationMessage = (error, item, fallbackMessage) => {
  const stockAvailable = extractStockAvailableFromError(error)
  const normalizedErrorMessage = String(error?.message ?? '').trim().toLowerCase()

  if (stockAvailable !== null) {
    return buildStockAlertMessage(item, stockAvailable)
  }

  if (normalizedErrorMessage === 'menu sedang habis.') {
    return buildStockAlertMessage(item, 0)
  }

  return error?.message || fallbackMessage
}

const formatOrderTime = (date) =>
  new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)

const defaultTableInfo = {
  outletName: 'Mie Gacoan Sleman - Babarsari',
  openHours: 'Buka hari ini, 00:00-23:59',
  tableNumber: 0,
  accessCode: '',
}

const sectionOptions = [
  { id: 'promo', label: 'Promo' },
  { id: 'food', label: 'Makanan' },
  { id: 'drink', label: 'Minuman' },
]

const mergeMenuItems = (...itemGroups) => {
  const menuMap = new Map()

  itemGroups.flat().forEach((item, index) => {
    if (!item?.id) return

    const previousItem = menuMap.get(item.id)
    const resolvedImage =
      previousItem?.image && String(previousItem.image).trim()
        ? previousItem.image
        : (item.image ?? '')
    const resolvedSectionId = item.sectionId ?? previousItem?.sectionId ?? 'food'
    const resolvedSectionLabel = item.sectionLabel ?? previousItem?.sectionLabel ?? 'Makanan'
    const resolvedType = item.type ?? previousItem?.type ?? 'makanan'

    menuMap.set(item.id, {
      ...previousItem,
      ...item,
      name: item.name ?? item.title ?? previousItem?.name ?? `Menu ${index + 1}`,
      title: item.title ?? item.name ?? previousItem?.title,
      caption: previousItem?.caption ?? item.caption ?? '',
      subtitle: item.subtitle ?? previousItem?.subtitle ?? item.sectionLabel ?? resolvedSectionLabel,
      sectionId: resolvedSectionId,
      sectionLabel: resolvedSectionLabel,
      type: resolvedType,
      groupLabel: item.groupLabel ?? previousItem?.groupLabel ?? resolvedSectionLabel,
      price: Number(item.price ?? previousItem?.price ?? 0),
      image: resolvedImage,
      stockAvailable: item.stockAvailable ?? previousItem?.stockAvailable ?? null,
    })
  })

  return Array.from(menuMap.values())
}

const buildQuantitiesFromCart = (cartItems = []) =>
  cartItems.reduce((result, item) => {
    const resolvedId = String(item?.id ?? '').trim()
    const resolvedQty = Number(item?.qty ?? 0)

    if (!resolvedId || resolvedQty <= 0) {
      return result
    }

    return {
      ...result,
      [resolvedId]: resolvedQty,
    }
  }, {})

const normalizeOrderKey = (value) => normalizeCustomerOrderKey(value)
const buildPromoKey = (promo) =>
  `${String(promo?.jenis || 'bundling').trim()}:${String(promo?.id || '').trim()}`
const resolvePromoLabel = (promo) => promo?.title || promo?.namaPromo || ''
const getOrderKeyValue = (accessCode, tableInfo = {}) =>
  getCustomerOrderKey({
    accessCode,
    ...tableInfo,
    tableNumber: Number(tableInfo.tableNumber) > 0 ? tableInfo.tableNumber : '',
  })
const START_ORDER_BOOTSTRAP_DEDUPE_MS = 1500

let recentStartOrderBootstrapKey = ''
let recentStartOrderBootstrapPromise = null
let recentStartOrderBootstrapTimer = null

const scheduleStartOrderBootstrapReset = (promise) => {
  if (recentStartOrderBootstrapTimer) {
    clearTimeout(recentStartOrderBootstrapTimer)
  }

  recentStartOrderBootstrapTimer = setTimeout(() => {
    if (recentStartOrderBootstrapPromise === promise) {
      recentStartOrderBootstrapKey = ''
      recentStartOrderBootstrapPromise = null
    }
  }, START_ORDER_BOOTSTRAP_DEDUPE_MS)
}

const startOrderForBootstrap = (accessCode = '', sessionToken = '') => {
  const requestKey = `${normalizeOrderKey(accessCode)}::${normalizeOrderKey(sessionToken)}`

  if (
    recentStartOrderBootstrapPromise &&
    recentStartOrderBootstrapKey === requestKey
  ) {
    return recentStartOrderBootstrapPromise
  }

  const requestPromise = startOrder(accessCode, sessionToken)

  recentStartOrderBootstrapKey = requestKey
  recentStartOrderBootstrapPromise = requestPromise
  scheduleStartOrderBootstrapReset(requestPromise)
  requestPromise.finally(() => {
    scheduleStartOrderBootstrapReset(requestPromise)
  })

  return requestPromise
}

function PilihMenuPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { accessCode } = useParams()
  const alert = useAlert()
  const incomingPageState = useMemo(
    () => (location.state && typeof location.state === 'object' ? location.state : {}),
    [location.state],
  )
  const incomingAccessCode = useMemo(() => {
    const queryParams = new URLSearchParams(location.search)
    const queryAccessCode = normalizeOrderKey(
      queryParams.get('accessCode')
      || queryParams.get('code')
      || queryParams.get('qr')
      || queryParams.get('meja')
      || queryParams.get('table'),
    )
    const stateAccessCode = normalizeOrderKey(
      location.state?.accessCode || location.state?.orderKey || location.state?.tableNumber,
    )

    return normalizeOrderKey(accessCode || queryAccessCode || stateAccessCode)
  }, [accessCode, location.search, location.state])
  const hydratedOrderKey = getOrderKeyValue(incomingAccessCode, incomingPageState)
  const completedCheckoutSession = useMemo(
    () => getStoredCompletedCustomerCheckoutSession(hydratedOrderKey || incomingAccessCode),
    [hydratedOrderKey, incomingAccessCode],
  )
  const storedOrderDraft = useMemo(
    () => (
      completedCheckoutSession
        ? {}
        : getStoredCustomerOrderDraft(hydratedOrderKey || incomingAccessCode)
    ),
    [completedCheckoutSession, hydratedOrderKey, incomingAccessCode],
  )
  const hydratedMenuItems = useMemo(
    () =>
      mergeMenuItems(
        storedOrderDraft.availableMenus ?? [],
        storedOrderDraft.items ?? [],
        incomingPageState.availableMenus ?? [],
        incomingPageState.items ?? [],
      ),
    [
      storedOrderDraft.availableMenus,
      storedOrderDraft.items,
      incomingPageState.availableMenus,
      incomingPageState.items,
    ],
  )
  const hydratedQuantities = useMemo(
    () =>
      buildQuantitiesFromCart(
        Array.isArray(incomingPageState.items) && incomingPageState.items.length
          ? incomingPageState.items
          : (storedOrderDraft.items ?? []),
      ),
    [incomingPageState.items, storedOrderDraft.items],
  )
  const stickyControlsRef = useRef(null)
  const promoSectionRef = useRef(null)
  const foodSectionRef = useRef(null)
  const drinkSectionRef = useRef(null)
  const [activeSectionId, setActiveSectionId] = useState(sectionOptions[0].id)
  const [searchTerm, setSearchTerm] = useState('')
  const [tableInfo, setTableInfo] = useState(() => ({
    ...defaultTableInfo,
    outletName:
      incomingPageState.outletName || storedOrderDraft.outletName || defaultTableInfo.outletName,
    openHours:
      incomingPageState.openHours || storedOrderDraft.openHours || defaultTableInfo.openHours,
    tableNumber: Number(incomingPageState.tableNumber || storedOrderDraft.tableNumber) || 0,
    accessCode: normalizeOrderKey(
      incomingPageState.accessCode || storedOrderDraft.accessCode || incomingAccessCode,
    ),
  }))
  const [menuItems, setMenuItems] = useState(() => hydratedMenuItems)
  const [quantities, setQuantities] = useState(() => hydratedQuantities)
  const [isStartingOrder, setIsStartingOrder] = useState(true)
  const [startOrderError, setStartOrderError] = useState('')
  const [customerSessionToken, setCustomerSessionToken] = useState(() => {
    if (completedCheckoutSession) {
      return ''
    }

    const storedSession = getStoredCustomerOrderSession()
    const sessionTokenFromState = normalizeOrderKey(
      incomingPageState.sessionToken || storedOrderDraft.sessionToken,
    )

    if (sessionTokenFromState) {
      return sessionTokenFromState
    }

    return hydratedOrderKey
      && normalizeOrderKey(storedSession.orderKey || storedSession.tableNumber) === hydratedOrderKey
      ? storedSession.sessionToken
      : ''
  })
  const [currentOrderNumber, setCurrentOrderNumber] = useState(() =>
    normalizeOrderKey(incomingPageState.orderNumber || storedOrderDraft.orderNumber),
  )
  const [isSyncingCart, setIsSyncingCart] = useState(false)
  const [cartSyncError, setCartSyncError] = useState('')
  const [promoOptions, setPromoOptions] = useState([])
  const [selectedPromoKey, setSelectedPromoKey] = useState(() =>
    normalizeOrderKey(incomingPageState.selectedPromoKey || storedOrderDraft.selectedPromoKey),
  )
  const [isPromoLoading, setIsPromoLoading] = useState(false)
  const [promoError, setPromoError] = useState('')
  const resolvedOrderKey = getOrderKeyValue(incomingAccessCode, {
    ...tableInfo,
    sessionToken: customerSessionToken,
    orderNumber: currentOrderNumber,
  })
  const activeCheckoutSession = useMemo(
    () => getStoredActiveCustomerCheckoutSession(incomingAccessCode),
    [incomingAccessCode],
  )

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const getSectionRef = (sectionId) => {
    if (sectionId === 'promo') return promoSectionRef
    if (sectionId === 'food') return foodSectionRef
    return drinkSectionRef
  }
  const bundlingPromoOptions = useMemo(
    () => promoOptions.filter((promo) => promo.jenis === 'bundling'),
    [promoOptions],
  )

  const visibleSections = sectionOptions.map((section) => {
    if (section.id === 'promo') {
      return {
        ...section,
        promos: bundlingPromoOptions.filter((promo) =>
          `${promo.title} ${promo.description} ${promo.jenis} ${promo.menuNames?.join(' ')}`
            .toLowerCase()
            .includes(normalizedSearch),
        ),
        items: [],
      }
    }

    return {
      ...section,
      promos: [],
      items: menuItems.filter(
        (item) =>
          item.sectionId === section.id &&
          `${item.name} ${item.caption} ${item.type} ${item.sectionLabel}`
            .toLowerCase()
            .includes(normalizedSearch),
      ),
    }
  })

  const selectedItems = menuItems
    .filter((item) => (quantities[item.id] ?? 0) > 0)
    .map((item) => ({
      ...item,
      qty: quantities[item.id],
    }))

  const selectedCount = selectedItems.reduce((sum, item) => sum + item.qty, 0)
  const subtotalPrice = selectedItems.reduce((sum, item) => sum + item.qty * item.price, 0)
  const selectedPromo =
    bundlingPromoOptions.find(
      (promo) => buildPromoKey(promo) === selectedPromoKey && promo.eligible,
    ) || null
  const selectedPromoLabel = resolvePromoLabel(selectedPromo)
  const discountAmount = selectedPromo?.discountAmount ?? 0
  const totalPrice = Math.max(0, subtotalPrice - discountAmount)
  const applyCartSnapshot = (cartData, fallbackMenus = menuItems) => {
    const mergedMenus = mergeMenuItems(fallbackMenus, cartData.cartItems ?? [])

    setMenuItems(mergedMenus.length ? mergedMenus : fallbackMenus)
    setQuantities(buildQuantitiesFromCart(cartData.cartItems))
  }
  const applyPromoSnapshot = (promoData) => {
    const nextPromos = (promoData?.promos ?? []).filter((promo) => promo.jenis === 'bundling')

    setPromoOptions(nextPromos)
    setSelectedPromoKey((currentKey) => {
      if (!currentKey) {
        return ''
      }

      return nextPromos.some((promo) => buildPromoKey(promo) === currentKey && promo.eligible)
        ? currentKey
        : ''
    })
  }

  const persistOrderSession = (nextSessionToken, nextOrderKey = resolvedOrderKey) => {
    const normalizedOrderKey = normalizeOrderKey(nextOrderKey)

    if (!nextSessionToken) {
      setCustomerSessionToken('')

      if (normalizedOrderKey) {
        clearStoredCustomerOrderSession()
      }

      return ''
    }

    persistCustomerOrderSession({
      sessionToken: nextSessionToken,
      orderKey: normalizedOrderKey,
    })
    setCustomerSessionToken(nextSessionToken)

    return nextSessionToken
  }

  const ensureCustomerSession = async () => {
    if (customerSessionToken) {
      return customerSessionToken
    }

    const resolvedAccessCode = normalizeOrderKey(incomingAccessCode || tableInfo.accessCode)
    const orderData = await startOrder(resolvedAccessCode)
    const mergedMenus = mergeMenuItems(orderData.menuItems ?? [], orderData.cartItems ?? [])
    const resolvedNextOrderKey = getOrderKeyValue(
      resolvedAccessCode,
      {
        accessCode: orderData.accessCode,
        tableNumber: orderData.tableNumber,
        sessionToken: orderData.sessionToken,
        orderNumber: orderData.orderNumber,
      },
    )

    setTableInfo({
      outletName: orderData.outletName || tableInfo.outletName || defaultTableInfo.outletName,
      openHours: orderData.openHours || tableInfo.openHours || defaultTableInfo.openHours,
      tableNumber: orderData.tableNumber || 0,
      accessCode: normalizeOrderKey(orderData.accessCode || resolvedAccessCode),
    })
    setCurrentOrderNumber(orderData.orderNumber || '')
    setMenuItems(mergedMenus)
    setQuantities(buildQuantitiesFromCart(orderData.cartItems))

    return persistOrderSession(orderData.sessionToken, resolvedNextOrderKey)
  }

  const syncPromoData = async (sessionTokenToUse) => {
    if (!sessionTokenToUse) {
      setPromoOptions([])
      setSelectedPromoKey('')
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
      setSelectedPromoKey('')
      setPromoError(error?.message || 'Gagal memuat promo pelanggan.')
    } finally {
      setIsPromoLoading(false)
    }
  }

  const syncCartAfterMutation = async (cartResponse, sessionTokenToUse) => {
    const resolvedSessionToken = persistOrderSession(
      cartResponse.sessionToken || sessionTokenToUse,
      resolvedOrderKey,
    )

    if (cartResponse.hasCartSnapshot) {
      applyCartSnapshot(cartResponse)
      await syncPromoData(resolvedSessionToken)
      return
    }

    if (!resolvedSessionToken) {
      return
    }

    const refreshedCart = await viewCart(resolvedSessionToken, tableInfo.tableNumber)

    persistOrderSession(refreshedCart.sessionToken || resolvedSessionToken, resolvedOrderKey)
    applyCartSnapshot(refreshedCart)
    await syncPromoData(resolvedSessionToken)
  }

  const handleBundlingPromoPress = async (promo) => {
    if (
      !promo
      || promo.jenis !== 'bundling'
      || isStartingOrder
      || isSyncingCart
      || isPromoLoading
    ) {
      return
    }

    const promoKey = buildPromoKey(promo)

    if (promo.eligible) {
      setSelectedPromoKey((currentKey) => (currentKey === promoKey ? '' : promoKey))
      return
    }

    const promoMenuIds = Array.isArray(promo.menuIds)
      ? promo.menuIds.map((value) => String(value ?? '').trim()).filter(Boolean)
      : []

    if (!promoMenuIds.length) {
      const message = 'Menu untuk promo bundling ini belum tersedia.'

      setPromoError(message)
      alert.error(message)
      return
    }

    setIsSyncingCart(true)
    setCartSyncError('')
    setPromoError('')

    try {
      let activeSessionToken = await ensureCustomerSession()
      let latestCartResponse = null

      for (const menuId of promoMenuIds) {
        latestCartResponse = await addToCart(
          buildCartItemPayload(menuId, 1, {
            tableNumber: tableInfo.tableNumber,
          }),
          activeSessionToken,
        )
        activeSessionToken = latestCartResponse.sessionToken || activeSessionToken
      }

      if (latestCartResponse) {
        await syncCartAfterMutation(latestCartResponse, activeSessionToken)
      }

      setSelectedPromoKey(promoKey)
    } catch (error) {
      const message = error?.message || 'Promo bundling belum berhasil dimasukkan ke keranjang.'

      setCartSyncError(message)
      alert.error(message)
    } finally {
      setIsSyncingCart(false)
    }
  }

  useEffect(() => {
    if (!completedCheckoutSession) {
      return
    }

    clearStoredCustomerOrderSession()
    clearStoredCustomerOrderDraft(hydratedOrderKey || incomingAccessCode)
    setCustomerSessionToken('')
  }, [completedCheckoutSession, hydratedOrderKey, incomingAccessCode])

  useEffect(() => {
    if (activeCheckoutSession) {
      return
    }

    if (!customerSessionToken) {
      setPromoOptions([])
      setSelectedPromoKey('')
      setPromoError('')
      setIsPromoLoading(false)
      return
    }

    syncPromoData(customerSessionToken)
  }, [activeCheckoutSession, customerSessionToken])

  useEffect(() => {
    if (completedCheckoutSession) {
      return
    }

    if (!resolvedOrderKey) {
      return
    }

    persistCustomerOrderDraft(resolvedOrderKey, {
      orderNumber: currentOrderNumber,
      outletName: tableInfo.outletName,
      openHours: tableInfo.openHours,
      tableNumber: tableInfo.tableNumber,
      accessCode: tableInfo.accessCode || incomingAccessCode,
      sessionToken: customerSessionToken,
      availableMenus: menuItems.map((item) => ({
        id: item.id,
        menuId: item.menuId || item.id,
        title: item.title || item.name,
        subtitle: item.subtitle || item.sectionLabel,
        description: item.caption || item.subtitle || '',
        category: item.type || item.sectionLabel || '',
        sectionLabel: item.sectionLabel || '',
        price: item.price,
        image: item.image || '',
      })),
      items: selectedItems.map((item) => ({
        id: item.id,
        menuId: item.menuId || item.id,
        title: item.name,
        subtitle: item.sectionLabel,
        image: item.image || '',
        qty: item.qty,
        price: item.price,
      })),
      selectedPromoKey,
    })
  }, [
    currentOrderNumber,
    resolvedOrderKey,
    tableInfo.outletName,
    tableInfo.openHours,
    tableInfo.tableNumber,
    tableInfo.accessCode,
    incomingAccessCode,
    customerSessionToken,
    menuItems,
    selectedItems,
    selectedPromoKey,
  ])

  const handleQuantityChange = async (itemId, delta) => {
    if (!delta || isSyncingCart || isStartingOrder) return

    const currentQuantity = quantities[itemId] ?? 0
    const existingItem = menuItems.find((item) => item.id === itemId)

    if (delta < 0 && currentQuantity <= 0) {
      return
    }

    if (delta > 0) {
      const stockAvailable = resolveStockAvailable(existingItem)

      if (stockAvailable !== null && currentQuantity >= stockAvailable) {
        const message = buildStockAlertMessage(existingItem, stockAvailable)

        setCartSyncError(message)
        alert.error(message)
        return
      }
    }

    setIsSyncingCart(true)
    setCartSyncError('')

    try {
      const sessionTokenForRequest = await ensureCustomerSession()
      const nextQuantity = currentQuantity + delta
      const payload = buildCartItemPayload(itemId, Math.max(1, nextQuantity), {
        cartItemId: existingItem?.cartItemId,
        tableNumber: tableInfo.tableNumber,
      })
      let cartResponse

      if (delta > 0) {
        cartResponse =
          currentQuantity > 0 && existingItem?.cartItemId
            ? await updateCartItem(existingItem.cartItemId, payload, sessionTokenForRequest)
            : await addToCart(payload, sessionTokenForRequest)
      } else if (currentQuantity <= 1) {
        cartResponse = await deleteFromCart(existingItem?.cartItemId, sessionTokenForRequest)
      } else {
        cartResponse = await updateCartItem(
          existingItem?.cartItemId,
          payload,
          sessionTokenForRequest,
        )
      }

      await syncCartAfterMutation(cartResponse, sessionTokenForRequest)
    } catch (error) {
      const stockAvailable = extractStockAvailableFromError(error)

      if (stockAvailable !== null) {
        setMenuItems((currentMenus) =>
          currentMenus.map((menuItem) =>
            menuItem.id === itemId
              ? {
                  ...menuItem,
                  stockAvailable,
                }
              : menuItem,
          ),
        )
      }

      const message = resolveCartMutationMessage(
        error,
        existingItem,
        'Gagal memperbarui keranjang.',
      )

      setCartSyncError(message)
      alert.error(message)
    } finally {
      setIsSyncingCart(false)
    }
  }

  const handleOpenOrderSummary = () => {
    if (!selectedCount || isSyncingCart || isStartingOrder) return

    const nextOrderNumber = currentOrderNumber || '-'

    navigate('/pelanggan/keranjang', {
      state: {
        orderNumber: nextOrderNumber,
        outletName: tableInfo.outletName,
        openHours: tableInfo.openHours,
        tableNumber: tableInfo.tableNumber,
        orderKey: resolvedOrderKey,
        accessCode: tableInfo.accessCode || resolvedOrderKey,
        submittedAt: formatOrderTime(new Date()),
        sessionToken: customerSessionToken,
        availableMenus: menuItems.map((item) => ({
          id: item.id,
          menuId: item.menuId || item.id,
          title: item.title || item.name,
          subtitle: item.subtitle || item.sectionLabel,
          description: item.caption || item.subtitle || '',
          category: item.type || item.sectionLabel || '',
          sectionLabel: item.sectionLabel || '',
          price: item.price,
          image: item.image || '',
        })),
        items: selectedItems.map((item) => ({
          id: item.id,
          menuId: item.menuId || item.id,
          title: item.name,
          subtitle: item.sectionLabel,
          image: item.image || '',
          qty: item.qty,
          price: item.price,
        })),
        selectedBundlingPromoKey: selectedPromoKey,
        selectedPromoKey,
        selectedPromoId: selectedPromo?.id || null,
        selectedPromoJenis: selectedPromo?.jenis || '',
        selectedPromoLabel,
        appliedPromo: selectedPromo,
        discountAmount,
        subtotal: subtotalPrice,
        totalPrice,
      },
    })
  }

  useEffect(() => {
    if (!activeCheckoutSession) {
      return
    }

    navigate('/pelanggan/pembayaran', {
      replace: true,
      state: activeCheckoutSession,
    })
  }, [activeCheckoutSession, navigate])

  useEffect(() => {
    if (activeCheckoutSession) {
      setIsStartingOrder(false)
      setStartOrderError('')
      setCartSyncError('')
      return
    }

    let isCancelled = false
    const storedSession = getStoredCustomerOrderSession()
    const normalizedOrderKey = normalizeOrderKey(hydratedOrderKey || incomingAccessCode)
    const shouldIgnorePersistedSession = Boolean(completedCheckoutSession)
    const hasStoredSessionForCurrentCode =
      !shouldIgnorePersistedSession && normalizedOrderKey
        ? normalizeOrderKey(storedSession.orderKey || storedSession.tableNumber) === normalizedOrderKey
        : Boolean(storedSession.sessionToken)
    const bootstrapSessionToken = normalizeOrderKey(
      shouldIgnorePersistedSession
        ? ''
        : incomingPageState.sessionToken
      || storedOrderDraft.sessionToken
      || (hasStoredSessionForCurrentCode ? storedSession.sessionToken : ''),
    )
    const hasHydratedCartState =
      hydratedMenuItems.length > 0 || Object.keys(hydratedQuantities).length > 0

    if (storedSession.sessionToken && (!hasStoredSessionForCurrentCode || shouldIgnorePersistedSession)) {
      clearStoredCustomerOrderSession()
    }

    if (hasHydratedCartState) {
      setTableInfo((current) => ({
        ...current,
        outletName: incomingPageState.outletName || current.outletName || defaultTableInfo.outletName,
        openHours: incomingPageState.openHours || current.openHours || defaultTableInfo.openHours,
        tableNumber: Number(incomingPageState.tableNumber) || current.tableNumber || 0,
        accessCode: normalizeOrderKey(incomingPageState.accessCode || incomingAccessCode),
      }))
      setMenuItems(hydratedMenuItems)
      setQuantities(hydratedQuantities)
    }

    if (bootstrapSessionToken) {
      persistCustomerOrderSession({
        sessionToken: bootstrapSessionToken,
        orderKey: normalizedOrderKey,
      })
      setCustomerSessionToken(bootstrapSessionToken)
    }

    setIsStartingOrder(true)
    setStartOrderError('')
    setCartSyncError('')

    startOrderForBootstrap(incomingAccessCode, bootstrapSessionToken)
      .then((orderData) => {
        if (isCancelled) return

        const mergedMenus = mergeMenuItems(orderData.menuItems ?? [], orderData.cartItems ?? [])
        const normalizedOrderKey = getOrderKeyValue(
          incomingAccessCode,
          {
            accessCode: orderData.accessCode,
            tableNumber: orderData.tableNumber,
            sessionToken: orderData.sessionToken,
            orderNumber: orderData.orderNumber,
          },
        )

        setTableInfo({
          outletName: orderData.outletName || defaultTableInfo.outletName,
          openHours: orderData.openHours || defaultTableInfo.openHours,
          tableNumber: orderData.tableNumber || 0,
          accessCode: normalizeOrderKey(orderData.accessCode || incomingAccessCode),
        })
        setCurrentOrderNumber(orderData.orderNumber || '')
        setMenuItems(mergedMenus)
        setQuantities(buildQuantitiesFromCart(orderData.cartItems))

        const nextSessionToken = orderData.sessionToken

        if (nextSessionToken) {
          persistCustomerOrderSession({
            sessionToken: nextSessionToken,
            orderKey: normalizedOrderKey,
          })
          setCustomerSessionToken(nextSessionToken)
        } else {
          setCustomerSessionToken('')

          if (normalizedOrderKey) {
            clearStoredCustomerOrderSession()
          }
        }
      })
      .catch((error) => {
        if (isCancelled) return

        setTableInfo((current) => ({
          ...current,
          accessCode: normalizeOrderKey(incomingPageState.accessCode || incomingAccessCode),
        }))

        if (!hasHydratedCartState) {
          setMenuItems([])
          setQuantities({})
          setCustomerSessionToken('')
        }

        setStartOrderError(error?.message || 'Gagal memuat menu. Coba scan ulang QR atau hubungi petugas.')
      })
      .finally(() => {
        if (!isCancelled) {
          setIsStartingOrder(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [
    incomingAccessCode,
    activeCheckoutSession,
    completedCheckoutSession,
    hydratedOrderKey,
    incomingPageState.accessCode,
    incomingPageState.openHours,
    incomingPageState.outletName,
    incomingPageState.sessionToken,
    incomingPageState.tableNumber,
    storedOrderDraft.sessionToken,
    hydratedMenuItems,
    hydratedQuantities,
  ])

  const scrollToSection = (sectionId) => {
    const sectionNode = getSectionRef(sectionId).current
    if (!sectionNode) return

    const stickyOffset = (stickyControlsRef.current?.getBoundingClientRect().height ?? 0) + 24
    const nextTop = sectionNode.getBoundingClientRect().top + window.scrollY - stickyOffset

    setActiveSectionId(sectionId)
    window.scrollTo({
      top: nextTop,
      behavior: 'smooth',
    })
  }

  useEffect(() => {
    const updateActiveSection = () => {
      const stickyOffset = (stickyControlsRef.current?.getBoundingClientRect().height ?? 0) + 28
      let nextSectionId = sectionOptions[0].id

      sectionOptions.forEach((section) => {
        const sectionNode = getSectionRef(section.id).current

        if (sectionNode && sectionNode.getBoundingClientRect().top <= stickyOffset) {
          nextSectionId = section.id
        }
      })

      setActiveSectionId((current) => (current === nextSectionId ? current : nextSectionId))
    }

    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('resize', updateActiveSection)

    return () => {
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('resize', updateActiveSection)
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#162031]">
      <div className="w-full overflow-hidden border-b border-[#eef1f5] bg-white shadow-[0_8px_20px_rgba(27,36,52,0.05)]">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <TopBarPelanggan
            title="Bop's Coffee & Eatery"
            subtitle=""
            badge="B"
            className="border-b-0 px-0 md:px-0"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 py-3 sm:px-6 sm:py-4 lg:px-8 lg:py-5">
        <div className="mt-2 flex flex-1">
          <main className="min-w-0 flex-1 rounded-[22px] border border-[#eef1f5] bg-white p-3 shadow-[0_16px_42px_rgba(27,36,52,0.07)] sm:p-4 lg:p-5">
             <div
              ref={stickyControlsRef}
              className="sticky top-0 z-30 -mx-3 border-b border-[#eef1f5] bg-white px-3 pb-3 pt-3 shadow-[0_8px_20px_rgba(27,36,52,0.05)] sm:-mx-4 sm:px-4 lg:-mx-5 lg:px-5"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <SearchBar
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Cari menu"
                    showButton={false}
                    className="w-full sm:max-w-[360px]"
                    inputClassName="h-10 rounded-[14px] border-[#cbd6ea] bg-white text-sm text-[#1b2434] focus:border-[#265F9C]"
                  />

                  <button
                    type="button"
                    onClick={handleOpenOrderSummary}
                    disabled={!selectedCount || isSyncingCart || isStartingOrder}
                    className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-[#cbd6ea] bg-white text-[#265F9C] shadow-[0_8px_18px_rgba(38,95,156,0.1)] transition hover:border-[#9fb6df] hover:bg-[#f7fbff] disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Buka ringkasan pesanan"
                  >
                    <FiShoppingCart className="h-4 w-4" />
                    <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-[#265F9C] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {selectedCount}
                    </span>
                  </button>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="scrollbar-hide -mx-1 flex items-center gap-2.5 overflow-x-auto px-1 pb-1 sm:hidden">
                    {sectionOptions.map((section) => {
                      const isActive = section.id === activeSectionId

                      return (
                        <button
                          key={section.id}
                          type="button"
                          onClick={() => scrollToSection(section.id)}
                          className={`shrink-0 rounded-full px-4.5 py-2 text-xs font-semibold transition-all ${isActive
                            ? 'bg-[#265F9C] text-white shadow-[0_4px_12px_rgba(38,95,156,0.18)]'
                            : 'bg-[#f0f2f5] text-[#1b2434]/70 hover:bg-[#e4e6e9]'
                            }`}
                        >
                          {section.label}
                        </button>
                      )
                    })}
                  </div>

                  <div className="scrollbar-hide -mx-1 hidden items-center gap-6 overflow-x-auto px-1 pb-1 sm:flex xl:flex-1">
                    {sectionOptions.map((section) => {
                      const isActive = section.id === activeSectionId

                      return (
                        <button
                          key={section.id}
                          type="button"
                          onClick={() => scrollToSection(section.id)}
                          className={`shrink-0 border-b-2 pb-2 text-left text-sm font-semibold transition-colors ${isActive
                            ? 'border-[#265F9C] text-[#141b28]'
                            : 'border-transparent text-[#141b28]/55'
                            }`}
                        >
                          {section.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 pb-20">
              {isStartingOrder ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center gap-5 rounded-[24px] border border-dashed border-[#cbd6ea] bg-[#f5f9fe] py-12">
                  <div className="h-14 w-14 animate-spin rounded-full border-4 border-[#e2e8f0] border-t-[#265F9C]"></div>
                  <div className="flex flex-col items-center gap-1">
                    <p className="text-lg font-bold text-[#265F9C]">
                      Sedang memuat data...
                    </p>
                    <p className="text-sm text-[#7f8795]">
                      Mohon tunggu sebentar
                    </p>
                  </div>
                </div>
              ) : null}

              {startOrderError ? (
                <div className="rounded-[22px] border border-[#f3d4d4] bg-[#fff6f6] px-4 py-4 text-sm text-[#b44a4a]">
                  {startOrderError}
                </div>
              ) : null}

              {cartSyncError ? (
                <div className="rounded-[22px] border border-[#f3d4d4] bg-[#fff6f6] px-4 py-4 text-sm text-[#b44a4a]">
                  {cartSyncError}
                </div>
              ) : null}

              {promoError ? (
                <div className="rounded-[22px] border border-[#f3d9bf] bg-[#fff8ee] px-4 py-4 text-sm text-[#9a622a]">
                  {promoError}
                </div>
              ) : null}

              {isSyncingCart ? (
                <div className="rounded-[22px] border border-[#dbe6f6] bg-[#f2f7fc] px-4 py-4 text-sm font-medium text-[#265F9C]">
                  Menyimpan perubahan keranjang...
                </div>
              ) : null}

              {!isStartingOrder && !startOrderError && !menuItems.length ? (
                <div className="rounded-[24px] border border-dashed border-[#d8dde6] bg-white px-4 py-12 text-center">
                  <p className="text-lg font-semibold text-[#222b39]">
                    Menu belum tersedia
                  </p>
                  <p className="mt-2 text-sm text-[#7f8795]">
                    Belum ada menu yang tersedia untuk sesi ini. Coba scan ulang QR atau hubungi petugas.
                  </p>
                </div>
              ) : null}

              <div className="space-y-10">
                {!isStartingOrder && menuItems.length > 0 && visibleSections.map((section) => {
                  const sectionRef = getSectionRef(section.id)

                  return (
                    <section
                      key={section.id}
                      ref={sectionRef}
                      className="scroll-mt-[280px]"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-[20px] font-semibold leading-tight text-[#162031] sm:text-[22px]">
                          {section.label}
                        </div>
                        <p className="text-xs font-semibold text-[#8a92a0] sm:text-sm">
                          {section.id === 'promo'
                            ? `${section.promos.length} promo tampil`
                            : `${section.items.length} menu tampil`}
                        </p>
                      </div>

                      {section.id === 'promo' ? (
                        isPromoLoading ? (
                          <div className="mt-5 rounded-[24px] border border-[#dbe6f6] bg-[#f2f7fc] px-4 py-10 text-center text-sm font-medium text-[#265F9C]">
                            Memuat promo dan diskon pelanggan...
                          </div>
                        ) : section.promos.length ? (
                          <div className="scrollbar-hide -mx-1 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mt-5 sm:gap-4">
                            {section.promos.map((promo) => (
                              <div
                                key={buildPromoKey(promo)}
                                className="w-[260px] shrink-0 snap-start sm:w-[280px]"
                              >
                                <CustomerPromoCard
                                  promo={promo}
                                  isSelected={buildPromoKey(promo) === selectedPromoKey}
                                  onSelect={() => handleBundlingPromoPress(promo)}
                                  disabled={
                                    isStartingOrder
                                    || isSyncingCart
                                    || isPromoLoading
                                  }
                                  actionLabel={
                                    promo.eligible
                                      ? (
                                          buildPromoKey(promo) === selectedPromoKey
                                            ? 'Bundling dipilih'
                                            : 'Pilih bundling'
                                        )
                                      : 'Tambah paket'
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-5 rounded-[24px] border border-dashed border-[#d8dde6] bg-white px-4 py-10 text-center">
                            <p className="text-lg font-semibold text-[#222b39]">
                              Belum ada promo yang cocok
                            </p>
                            <p className="mt-2 text-sm text-[#7f8795]">
                              Tambahkan kombinasi menu yang sesuai atau ubah pencarian untuk melihat promo lain.
                            </p>
                          </div>
                        )
                      ) : section.items.length ? (
                        <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-5 sm:grid-cols-2 sm:gap-4 md:gap-5 lg:grid-cols-3 xl:gap-6">
                          {section.items.map((item) => (
                            <MenuCardPelanggan
                              key={item.id}
                              item={item}
                              quantity={quantities[item.id] ?? 0}
                              onIncrement={() => handleQuantityChange(item.id, 1)}
                              onDecrement={() => handleQuantityChange(item.id, -1)}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="mt-5 rounded-[24px] border border-dashed border-[#d8dde6] bg-white px-4 py-10 text-center">
                          <p className="text-lg font-semibold text-[#222b39]">
                            Belum ada menu {section.label.toLowerCase()}
                          </p>
                          <p className="mt-2 text-sm text-[#7f8795]">
                            Coba ubah kata kunci pencarian untuk melihat menu lain di section ini.
                          </p>
                        </div>
                      )}
                    </section>
                  )
                })}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

export default PilihMenuPage
