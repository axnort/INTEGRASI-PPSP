import { useEffect, useMemo, useState } from 'react'
import {
  FiArrowLeft,
  FiMinus,
  FiPlus,
  FiShoppingBag,
} from './components/CustomerIcons.jsx'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import TopBarPelanggan from './components/TopBarPelanggan'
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
  clearStoredCustomerOrderSession,
  persistCustomerOrderDraft,
  getStoredCustomerOrderSession,
  persistCustomerOrderSession,
} from './services/customerOrderSession'
import { getStoredActiveCustomerCheckoutSession } from './services/customerCheckoutSession'
import {
  getCustomerOrderKey,
  normalizeCustomerOrderKey,
} from './utils/customerOrderHelpers'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`
const normalizeOrderKey = (value) => normalizeCustomerOrderKey(value)
const buildPromoKey = (promo) =>
  `${String(promo?.jenis || 'bundling').trim()}:${String(promo?.id || '').trim()}`
const resolvePromoLabel = (promo) => promo?.title || promo?.namaPromo || ''
const formatOrderTime = (date) =>
  new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)

const fallbackSummaryState = {
  orderNumber: '',
  outletName: "Bop's Coffee & Eatery",
  openHours: '',
  tableNumber: 0,
  accessCode: '',
  orderKey: '',
  submittedAt: '',
  sessionToken: '',
  items: [],
  availableMenus: [],
  selectedBundlingPromoKey: '',
  selectedPromoKey: '',
  selectedPromoLabel: '',
  appliedPromo: null,
  discountAmount: 0,
  subtotal: 0,
  totalPrice: 0,
}

const normalizeItemSubtitle = (item) =>
  String(
    item?.subtitle
    ?? item?.sectionLabel
    ?? item?.groupLabel
    ?? item?.KATEGORI_MENU
    ?? item?.kategori
    ?? item?.category
    ?? '',
  ).trim()

const normalizeItemCategory = (item) => {
  const normalizedValue = String(
    item?.category
    ?? item?.kategori
    ?? item?.KATEGORI_MENU
    ?? item?.sectionLabel
    ?? item?.groupLabel
    ?? item?.subtitle
    ?? '',
  ).trim().toLowerCase()

  if (!normalizedValue) {
    return ''
  }

  if (normalizedValue.includes('minum')) {
    return 'minuman'
  }

  if (normalizedValue.includes('makan')) {
    return 'makanan'
  }

  return normalizedValue
}

const normalizeItemImage = (item) =>
  String(
    item?.image
    ?? item?.photo
    ?? item?.foto
    ?? item?.LINK_FOTO_MENU
    ?? item?.link_foto_menu
    ?? '',
  ).trim()

const normalizeItemPrice = (item) =>
  Math.max(
    0,
    Number(
      item?.price
      ?? item?.HARGA_FINAL
      ?? item?.HARGA_SATUAN
      ?? item?.HARGA_JUAL_MENU
      ?? 0,
    ),
  )

const normalizeSummaryItem = (item, index = 0) => ({
  id: String(item?.id ?? `item-${index + 1}`),
  menuId: String(item?.menuId ?? item?.id ?? `item-${index + 1}`),
  cartItemId: String(item?.cartItemId ?? ''),
  title: String(item?.title ?? item?.name ?? `Item ${index + 1}`),
  subtitle: normalizeItemSubtitle(item),
  image: normalizeItemImage(item),
  qty: Math.max(0, Number(item?.qty ?? 0)),
  price: normalizeItemPrice(item),
})

const normalizeCatalogItem = (item, index = 0) => ({
  id: String(item?.id ?? item?.menuId ?? `menu-${index + 1}`),
  menuId: String(item?.menuId ?? item?.id ?? `menu-${index + 1}`),
  title: String(item?.title ?? item?.name ?? `Menu ${index + 1}`),
  subtitle: normalizeItemSubtitle(item) || 'Menu',
  description: String(
    item?.description
    ?? item?.caption
    ?? item?.deskripsi
    ?? item?.keterangan
    ?? '',
  ).trim(),
  category: String(
    item?.category
    ?? item?.kategori
    ?? item?.KATEGORI_MENU
    ?? item?.sectionLabel
    ?? item?.groupLabel
    ?? '',
  ).trim(),
  sectionLabel: String(
    item?.sectionLabel
    ?? item?.groupLabel
    ?? item?.category
    ?? item?.kategori
    ?? item?.KATEGORI_MENU
    ?? '',
  ).trim(),
  image: normalizeItemImage(item),
  price: normalizeItemPrice(item),
})

const normalizeSummaryReference = (item, index = 0) => ({
  id: String(item?.id ?? item?.menuId ?? `item-${index + 1}`),
  menuId: String(item?.menuId ?? item?.id ?? `item-${index + 1}`),
  title: String(item?.title ?? item?.name ?? `Item ${index + 1}`),
  subtitle: normalizeItemSubtitle(item),
  image: normalizeItemImage(item),
  price: normalizeItemPrice(item),
})

const buildSummaryReferenceMap = (...groups) => {
  const referenceMap = new Map()

  groups.flat().forEach((item, index) => {
    if (!item) {
      return
    }

    const normalizedItem = normalizeSummaryReference(item, index)
    const keys = [normalizedItem.id, normalizedItem.menuId].filter(Boolean)

    keys.forEach((key) => {
      const previousItem = referenceMap.get(key)

      referenceMap.set(key, {
        ...previousItem,
        ...normalizedItem,
        subtitle: normalizedItem.subtitle || previousItem?.subtitle || '',
        image: normalizedItem.image || previousItem?.image || '',
        price: normalizedItem.price || previousItem?.price || 0,
      })
    })
  })

  return referenceMap
}

const hydrateSummaryItems = (items = [], ...referenceGroups) => {
  const referenceMap = buildSummaryReferenceMap(...referenceGroups)

  return items
    .map((item, index) => {
      const normalizedItem = normalizeSummaryItem(item, index)
      const referenceItem =
        referenceMap.get(normalizedItem.id)
        ?? referenceMap.get(normalizedItem.menuId)
        ?? null

      return {
        ...normalizedItem,
        subtitle: normalizedItem.subtitle || referenceItem?.subtitle || '',
        image: normalizedItem.image || referenceItem?.image || '',
        price: normalizedItem.price || referenceItem?.price || 0,
      }
    })
    .filter((item) => item.qty > 0)
}

const mergeCatalogItems = (...groups) => {
  const itemMap = new Map()

  groups.flat().forEach((item, index) => {
    const normalizedItem = normalizeCatalogItem(item, index)

    if (!normalizedItem.id) {
      return
    }

    itemMap.set(normalizedItem.id, {
      ...itemMap.get(normalizedItem.id),
      ...normalizedItem,
    })
  })

  return Array.from(itemMap.values())
}

function MenuThumbnail({ imageUrl, title }) {
  const [imageError, setImageError] = useState(false)

  if (imageUrl && !imageError) {
    return (
      <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[18px] border border-[#e8edf5] bg-white shadow-[0_8px_18px_rgba(27,36,52,0.06)] sm:h-[82px] sm:w-[82px]">
        <img
          src={imageUrl}
          alt={title || 'Menu'}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      </div>
    )
  }

  return (
    <div className="relative grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[18px] border border-[#e8edf5] bg-[linear-gradient(180deg,#e8f1fc_0%,#ffffff_54%,#d0e1f5_100%)] shadow-[0_8px_18px_rgba(27,36,52,0.06)] sm:h-[82px] sm:w-[82px]">
      <div className="absolute left-1/2 top-4 h-8 w-8 -translate-x-1/2 rounded-full bg-[#bfd8ff] blur-xl" />
      <div className="absolute bottom-3 h-9 w-12 rounded-[999px] border-[5px] border-[#80aee7] bg-white shadow-[0_10px_18px_rgba(27,36,52,0.08)]" />
      <FiShoppingBag className="relative z-10 h-5 w-5 text-[#265F9C]" />
    </div>
  )
}

function OrderItemRow({ item, onIncrease, onDecrease, disabled = false }) {
  const [imageError, setImageError] = useState(false)

  return (
    <div className="rounded-[16px] border border-[#e8edf5] bg-white p-3 shadow-[0_8px_20px_rgba(27,36,52,0.04)] sm:rounded-[20px] sm:p-4">
      <div className="flex items-center gap-3">
        {/* Left: Thumbnail (smaller: 60px on mobile, 72px on desktop) */}
        <div className="h-[60px] w-[60px] shrink-0 overflow-hidden rounded-[14px] border border-[#e8edf5] bg-white shadow-[0_4px_10px_rgba(27,36,52,0.04)] sm:h-[72px] sm:w-[72px] sm:rounded-[18px]">
          {item.image && !imageError ? (
            <img
              src={item.image}
              alt={item.title || 'Menu'}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="relative grid h-full w-full place-items-center bg-[linear-gradient(180deg,#e8f1fc_0%,#ffffff_54%,#d0e1f5_100%)]">
              <FiShoppingBag className="h-4 w-4 text-[#265F9C] sm:h-5 sm:w-5" />
            </div>
          )}
        </div>

        {/* Center: Title, Subtitle, Unit Price */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#162031] sm:text-base">{item.title}</p>
          <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.12em] text-[#8891a0] sm:text-xs">
            {item.subtitle || 'Menu'}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#265F9C] sm:text-sm">
            {formatCurrency(item.price)}
          </p>
        </div>

        {/* Right: Quantity Controls and Total Price */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 rounded-[12px] bg-[#f7f9fc] p-1 border border-[#e8edf5]">
            <button
              type="button"
              onClick={onDecrease}
              disabled={disabled}
              className="grid h-7 w-7 place-items-center rounded-full border border-[#cbdcf2] bg-white text-[#265F9C] disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:w-8"
              aria-label={`Kurangi ${item.title}`}
            >
              <FiMinus className="h-3 w-3" />
            </button>
            <span className="min-w-5 text-center text-sm font-semibold text-[#162031] sm:min-w-6 sm:text-base">
              {item.qty}
            </span>
            <button
              type="button"
              onClick={onIncrease}
              disabled={disabled}
              className="grid h-7 w-7 place-items-center rounded-full border border-[#cbdcf2] bg-white text-[#265F9C] disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:w-8"
              aria-label={`Tambah ${item.title}`}
            >
              <FiPlus className="h-3 w-3" />
            </button>
          </div>
          <p className="text-[11px] font-bold text-[#162031] sm:text-xs">
            {formatCurrency(item.qty * item.price)}
          </p>
        </div>
      </div>
    </div>
  )
}

function RecommendationCard({ item, onAdd, disabled = false }) {
  const [imageError, setImageError] = useState(false)

  return (
    <div className="w-[min(268px,calc(100vw-3.5rem))] max-w-full shrink-0 snap-start rounded-[22px] border border-[#edf1f6] bg-white px-3.5 py-3.5 shadow-[0_12px_28px_rgba(27,36,52,0.05)] sm:w-[320px] sm:max-w-[360px] sm:rounded-[24px] sm:px-4 sm:py-4">
      <div className="flex items-center gap-3 sm:gap-4">
        {item.image && !imageError ? (
          <div className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[18px] border border-[#e8edf5] bg-white sm:h-[92px] sm:w-[96px]">
            <img
              src={item.image}
              alt={item.title || 'Menu'}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          </div>
        ) : (
          <div className="relative grid h-[84px] w-[84px] shrink-0 place-items-center overflow-hidden rounded-[18px] bg-[linear-gradient(180deg,#e8f1fc_0%,#ffffff_54%,#d0e1f5_100%)] sm:h-[92px] sm:w-[96px]">
            <div className="absolute left-1/2 top-5 h-8 w-8 -translate-x-1/2 rounded-full bg-[#bfd8ff] blur-xl" />
            <div className="absolute bottom-3 h-10 w-14 rounded-[999px] border-[6px] border-[#80aee7] bg-white shadow-[0_10px_18px_rgba(27,36,52,0.08)]" />
            <FiShoppingBag className="relative z-10 h-5 w-5 text-[#265F9C]" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold uppercase tracking-[0.04em] text-[#162031] sm:text-[16px]">
            {item.title}
          </p>
          <p className="mt-2 text-xs leading-5 text-[#7f8795] sm:text-sm sm:leading-6">
            {item.description}
          </p>
          <p className="mt-4 text-base font-semibold text-[#3a414d] sm:mt-5 sm:text-[18px]">
            {formatCurrency(item.price)}
          </p>
        </div>

        <button
          type="button"
          onClick={onAdd}
          disabled={disabled}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[#265F9C] text-[#265F9C] transition hover:bg-[#e8f1fc] disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:w-11"
          aria-label={`Tambah ${item.title}`}
        >
          <FiPlus className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}

function KeranjangPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const alert = useAlert()

  const summaryState = useMemo(() => {
    const locationState =
      location.state && typeof location.state === 'object' ? location.state : fallbackSummaryState
    const items = Array.isArray(locationState.items)
      ? locationState.items.map(normalizeSummaryItem).filter((item) => item.qty > 0)
      : []
    const availableMenus = Array.isArray(locationState.availableMenus)
      ? locationState.availableMenus.map(normalizeCatalogItem).filter((item) => item.id)
      : []

    return {
      ...fallbackSummaryState,
      ...locationState,
      items,
      availableMenus,
      submittedAt: locationState.submittedAt || formatOrderTime(new Date()),
    }
  }, [location.state])

  const resolvedTableNumber = Number(summaryState.tableNumber || 0)
  const resolvedOrderKey = getCustomerOrderKey({
    ...summaryState,
    tableNumber: resolvedTableNumber,
  })
  const backToMenuPath = normalizeOrderKey(summaryState.accessCode)
    ? `/pelanggan/scan-qr/${encodeURIComponent(normalizeOrderKey(summaryState.accessCode))}`
    : '/pelanggan/scan-qr'
  const activeCheckoutSession = useMemo(
    () => getStoredActiveCustomerCheckoutSession(resolvedOrderKey),
    [resolvedOrderKey],
  )
  const [orderItems, setOrderItems] = useState(() => summaryState.items)
  const [availableMenus, setAvailableMenus] = useState(() => summaryState.availableMenus)
  const [customerSessionToken, setCustomerSessionToken] = useState(() => {
    const storedSession = getStoredCustomerOrderSession()

    if (summaryState.sessionToken) {
      return summaryState.sessionToken
    }

    if (
      resolvedOrderKey &&
      normalizeOrderKey(storedSession.orderKey || storedSession.tableNumber) === resolvedOrderKey
    ) {
      return storedSession.sessionToken
    }

    return ''
  })
  const [promoOptions, setPromoOptions] = useState([])
  const [selectedBundlingPromoKey, setSelectedBundlingPromoKey] = useState(() =>
    normalizeOrderKey(summaryState.selectedBundlingPromoKey || summaryState.selectedPromoKey),
  )
  const [isCartLoading, setIsCartLoading] = useState(Boolean(summaryState.items?.length))
  const [isCartMutating, setIsCartMutating] = useState(false)
  const [isPromoLoading, setIsPromoLoading] = useState(false)
  const [cartError, setCartError] = useState('')
  const [promoError, setPromoError] = useState('')
  const [hasLoadedPromoSnapshot, setHasLoadedPromoSnapshot] = useState(false)

  const activeBundlingPromo = useMemo(
    () =>
      promoOptions.find(
        (promo) =>
          promo.jenis === 'bundling'
          && buildPromoKey(promo) === selectedBundlingPromoKey
          && promo.eligible,
      ) || null,
    [promoOptions, selectedBundlingPromoKey],
  )
  const selectedCount = orderItems.reduce((sum, item) => sum + item.qty, 0)
  const subtotal = orderItems.reduce((sum, item) => sum + item.qty * item.price, 0)
  const discountAmount = hasLoadedPromoSnapshot
    ? Number(activeBundlingPromo?.discountAmount || 0)
    : Math.max(0, Number(summaryState.discountAmount || 0))
  const selectedPromoLabel = hasLoadedPromoSnapshot
    ? resolvePromoLabel(activeBundlingPromo)
    : summaryState.selectedPromoLabel
  const totalPrice = Math.max(0, subtotal - discountAmount)
  const recommendationState = useMemo(() => {
    const selectedIds = new Set(
      orderItems.flatMap((item) => [String(item.id || ''), String(item.menuId || '')]),
    )
    const availableRecommendationPool = availableMenus.filter(
      (item) =>
        !selectedIds.has(String(item.id || ''))
        && !selectedIds.has(String(item.menuId || '')),
    )
    const cartCategories = Array.from(
      new Set(orderItems.map((item) => normalizeItemCategory(item)).filter(Boolean)),
    )
    const cartCategory = cartCategories.length === 1 ? cartCategories[0] : ''
    const complementaryCategory =
      cartCategory === 'minuman'
        ? 'makanan'
        : cartCategory === 'makanan'
          ? 'minuman'
          : ''
    const matchedMenus = complementaryCategory
      ? availableRecommendationPool.filter(
          (item) => normalizeItemCategory(item) === complementaryCategory,
        )
      : []
    const fallbackMenus = availableRecommendationPool.filter(
      (item) =>
        !matchedMenus.some(
          (matchedMenu) =>
            matchedMenu.id === item.id || matchedMenu.menuId === item.menuId,
        ),
    )
    const prioritizedMenus = matchedMenus.length ? matchedMenus : fallbackMenus
    const itemsToShow = prioritizedMenus.slice(0, 5)

    if (matchedMenus.length && complementaryCategory === 'makanan') {
      return {
        title: 'Cocok dengan pesananmu',
        description: 'Kamu sudah pilih minuman. Coba tambahkan makanan untuk melengkapi pesanan.',
        items: itemsToShow,
        emptyMessage: 'Belum ada menu makanan lain yang bisa direkomendasikan saat ini.',
      }
    }

    if (matchedMenus.length && complementaryCategory === 'minuman') {
      return {
        title: 'Cocok dengan pesananmu',
        description: 'Kamu sudah pilih makanan. Coba tambahkan minuman agar pesananmu lebih lengkap.',
        items: itemsToShow,
        emptyMessage: 'Belum ada menu minuman lain yang bisa direkomendasikan saat ini.',
      }
    }

    if (cartCategories.length > 1) {
      return {
        title: 'Pilihan Tambahan',
        description: 'Pesananmu sudah berisi makanan dan minuman. Ini menu lain yang masih bisa ditambahkan.',
        items: itemsToShow,
        emptyMessage: 'Belum ada menu tambahan lain yang bisa ditampilkan.',
      }
    }

    if (complementaryCategory) {
      return {
        title: 'Menu Rekomendasi',
        description:
          complementaryCategory === 'makanan'
            ? 'Belum ada makanan yang cocok ditampilkan, jadi kami tampilkan pilihan menu lainnya.'
            : 'Belum ada minuman yang cocok ditampilkan, jadi kami tampilkan pilihan menu lainnya.',
        items: itemsToShow,
        emptyMessage: 'Belum ada rekomendasi tambahan dari data menu backend untuk ditampilkan.',
      }
    }

    return {
      title: 'Menu Rekomendasi',
      description: 'Tambahan cepat untuk melengkapi pesanan sebelum checkout.',
      items: itemsToShow,
      emptyMessage: 'Belum ada rekomendasi tambahan dari data menu backend untuk ditampilkan.',
    }
  }, [availableMenus, orderItems])
  const recommendationMenus = recommendationState.items

  const replaceOrderItems = (items = [], ...referenceGroups) => {
    setOrderItems((currentItems) =>
      hydrateSummaryItems(
        items,
        availableMenus,
        currentItems,
        summaryState.items,
        ...referenceGroups,
      ),
    )
  }

  const persistOrderSession = (nextSessionToken, nextTableNumber = resolvedOrderKey) => {
    const normalizedOrderKey = normalizeOrderKey(nextTableNumber)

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

  const syncPromoData = async (sessionTokenToUse) => {
    if (!sessionTokenToUse) {
      setPromoOptions([])
      setSelectedBundlingPromoKey('')
      setPromoError('')
      setIsPromoLoading(false)
      setHasLoadedPromoSnapshot(false)
      return
    }

    setIsPromoLoading(true)
    setPromoError('')

    try {
      const promoData = await getCustomerPromos(sessionTokenToUse)
      const nextPromos = (promoData?.promos ?? []).filter((promo) => promo.jenis === 'bundling')

      persistOrderSession(promoData.sessionToken || sessionTokenToUse, resolvedOrderKey)
      setPromoOptions(nextPromos)
      setSelectedBundlingPromoKey((currentKey) => {
        if (!currentKey) {
          return ''
        }

        return nextPromos.some((promo) => buildPromoKey(promo) === currentKey && promo.eligible)
          ? currentKey
          : ''
      })
      setHasLoadedPromoSnapshot(true)
    } catch (error) {
      setPromoOptions([])
      setPromoError(error?.message || 'Promo pelanggan belum bisa dimuat.')
    } finally {
      setIsPromoLoading(false)
    }
  }

  const applyLocalItemChange = (itemId, delta, fallbackItem = null) => {
    setOrderItems((current) => {
      const existingItem = current.find((item) => item.id === itemId)

      if (!existingItem && delta > 0 && fallbackItem) {
        return [
          ...current,
          {
            ...fallbackItem,
            qty: Math.max(1, Number(fallbackItem.qty ?? delta ?? 1)),
          },
        ]
      }

      return current
        .map((item) =>
          item.id === itemId
            ? {
                ...item,
                qty: Math.max(0, item.qty + delta),
              }
            : item,
        )
        .filter((item) => item.qty > 0)
    })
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

  const syncCartSnapshot = async (cartResponse, sessionTokenToUse, fallbackUpdater) => {
    const nextSessionToken = persistOrderSession(
      cartResponse.sessionToken || sessionTokenToUse,
      resolvedOrderKey,
    )

    if (cartResponse.hasCartSnapshot) {
      replaceOrderItems(cartResponse.cartItems ?? [])
      await syncPromoData(nextSessionToken)
      return
    }

    if (nextSessionToken) {
      const refreshedCart = await viewCart(nextSessionToken, resolvedTableNumber)

      persistOrderSession(refreshedCart.sessionToken || nextSessionToken, resolvedOrderKey)
      replaceOrderItems(refreshedCart.cartItems ?? [])
      await syncPromoData(nextSessionToken)
      return
    }

    fallbackUpdater?.()
  }

  const ensureCustomerSession = async () => {
    if (customerSessionToken) {
      return customerSessionToken
    }

    const orderData = await startOrder(resolvedOrderKey)
    const bootstrapMenuItems = orderData.menuItems ?? []

    if (bootstrapMenuItems.length) {
      setAvailableMenus((current) => mergeCatalogItems(current, bootstrapMenuItems))
    }
    const nextSessionToken = persistOrderSession(orderData.sessionToken, resolvedOrderKey)

    if (nextSessionToken && !orderData.cartItems?.length && orderItems.length) {
      await syncItemsToCart(orderItems, nextSessionToken)

      const refreshedCart = await viewCart(nextSessionToken, resolvedTableNumber)

      persistOrderSession(refreshedCart.sessionToken || nextSessionToken, resolvedOrderKey)
      replaceOrderItems(refreshedCart.cartItems ?? [], bootstrapMenuItems)
      await syncPromoData(nextSessionToken)
    } else if (orderData.cartItems?.length) {
      replaceOrderItems(orderData.cartItems ?? [], bootstrapMenuItems)
    }

    return nextSessionToken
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
      return
    }

    if (!customerSessionToken) {
      setPromoOptions([])
      setPromoError('')
      setIsPromoLoading(false)
      setHasLoadedPromoSnapshot(false)
      return
    }

    syncPromoData(customerSessionToken)
  }, [activeCheckoutSession, customerSessionToken])

  useEffect(() => {
    if (!resolvedOrderKey) {
      return
    }

    persistCustomerOrderDraft(resolvedOrderKey, {
      outletName: summaryState.outletName,
      openHours: summaryState.openHours,
      tableNumber: resolvedTableNumber,
      accessCode: summaryState.accessCode || resolvedOrderKey,
      sessionToken: customerSessionToken || summaryState.sessionToken,
      availableMenus,
      items: orderItems,
      selectedPromoKey: activeBundlingPromo ? selectedBundlingPromoKey : '',
    })
  }, [
    resolvedOrderKey,
    summaryState.outletName,
    summaryState.openHours,
    summaryState.accessCode,
    summaryState.sessionToken,
    resolvedTableNumber,
    customerSessionToken,
    availableMenus,
    orderItems,
    activeBundlingPromo,
    selectedBundlingPromoKey,
  ])

  useEffect(() => {
    if (activeCheckoutSession) {
      setIsCartLoading(false)
      setCartError('')
      return undefined
    }

    let isCancelled = false
    const storedSession = getStoredCustomerOrderSession()
    const sessionTokenForTable =
      summaryState.sessionToken
      || (normalizeOrderKey(storedSession.orderKey || storedSession.tableNumber) === resolvedOrderKey
        ? storedSession.sessionToken
        : '')

    if (storedSession.sessionToken && !sessionTokenForTable && resolvedOrderKey) {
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
        let bootstrapMenuItems = []

        if (!activeSessionToken) {
          const orderData = await startOrder(resolvedOrderKey)

          if (isCancelled) return

          bootstrapMenuItems = orderData.menuItems ?? []

          if (bootstrapMenuItems.length) {
            setAvailableMenus((current) => mergeCatalogItems(current, bootstrapMenuItems))
          }

          activeSessionToken = persistOrderSession(orderData.sessionToken, resolvedOrderKey)

          if (orderData.cartItems?.length) {
            replaceOrderItems(orderData.cartItems ?? [], bootstrapMenuItems)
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
          replaceOrderItems(cartData.cartItems ?? [], bootstrapMenuItems)
          return
        }

        if (nextSessionToken && summaryState.items.length) {
          await syncItemsToCart(summaryState.items, nextSessionToken)

          if (isCancelled) return

          const refreshedCart = await viewCart(nextSessionToken, resolvedTableNumber)

          if (isCancelled) return

          persistOrderSession(refreshedCart.sessionToken || nextSessionToken, resolvedOrderKey)
          replaceOrderItems(refreshedCart.cartItems ?? [], bootstrapMenuItems)
          return
        }

        setOrderItems(summaryState.items)
      } catch (error) {
        if (isCancelled) return

        setOrderItems(summaryState.items)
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
    resolvedOrderKey,
    resolvedTableNumber,
    summaryState.items,
    summaryState.sessionToken,
  ])

  const handleUpdateQty = async (id, delta) => {
    if (!delta || isCartMutating) return

    const existingItem = orderItems.find((item) => item.id === id)

    if (delta < 0 && !existingItem) {
      return
    }

    setIsCartMutating(true)
    setCartError('')

    try {
      const sessionTokenForRequest = await ensureCustomerSession()
      const nextQuantity = Math.max(1, Number(existingItem?.qty ?? 0) + delta)
      const payload = buildCartItemPayload(existingItem?.menuId || id, nextQuantity, {
        cartItemId: existingItem?.cartItemId,
        tableNumber: resolvedTableNumber,
      })
      let cartResponse

      if (delta > 0) {
        cartResponse =
          existingItem?.qty > 0 && existingItem?.cartItemId
            ? await updateCartItem(existingItem.cartItemId, payload, sessionTokenForRequest)
            : await addToCart(payload, sessionTokenForRequest)
      } else if (existingItem?.qty <= 1) {
        cartResponse = await deleteFromCart(existingItem?.cartItemId, sessionTokenForRequest)
      } else {
        cartResponse = await updateCartItem(
          existingItem?.cartItemId,
          payload,
          sessionTokenForRequest,
        )
      }

      await syncCartSnapshot(cartResponse, sessionTokenForRequest, () =>
        applyLocalItemChange(id, delta, existingItem),
      )
    } catch (error) {
      const message = error?.message || 'Gagal memperbarui jumlah pesanan.'

      setCartError(message)
      alert.error(message)
    } finally {
      setIsCartMutating(false)
    }
  }

  const handleAddRecommendation = async (menu) => {
    if (isCartMutating) return

    setIsCartMutating(true)
    setCartError('')

    try {
      const sessionTokenForRequest = await ensureCustomerSession()
      const existingItem = orderItems.find((item) => item.id === menu.id)
      const payload = buildCartItemPayload(menu.id, (existingItem?.qty ?? 0) + 1, {
        cartItemId: existingItem?.cartItemId,
        tableNumber: resolvedTableNumber,
      })
      const cartResponse =
        existingItem?.qty > 0 && existingItem?.cartItemId
          ? await updateCartItem(existingItem.cartItemId, payload, sessionTokenForRequest)
          : await addToCart(payload, sessionTokenForRequest)

      await syncCartSnapshot(cartResponse, sessionTokenForRequest, () =>
        applyLocalItemChange(menu.id, 1, {
          id: menu.id,
          menuId: menu.id,
          title: menu.title,
          subtitle: menu.subtitle,
          image: menu.image || '',
          qty: 1,
          price: menu.price,
        }),
      )
    } catch (error) {
      const message = error?.message || 'Gagal menambahkan menu rekomendasi.'

      setCartError(message)
      alert.error(message)
    } finally {
      setIsCartMutating(false)
    }
  }

  const handleBackToMenu = () => {
    navigate(backToMenuPath, {
      state: {
        outletName: summaryState.outletName,
        openHours: summaryState.openHours,
        tableNumber: resolvedTableNumber,
        accessCode: summaryState.accessCode || resolvedOrderKey,
        orderKey: resolvedOrderKey,
        sessionToken: customerSessionToken || summaryState.sessionToken,
        availableMenus,
        items: orderItems,
        selectedPromoKey: activeBundlingPromo ? selectedBundlingPromoKey : '',
      },
    })
  }

  const handleCheckout = () => {
    if (!selectedCount) {
      return
    }

    navigate('/pelanggan/pesanan', {
      state: {
        ...summaryState,
        fromSummary: true,
        orderKey: resolvedOrderKey,
        accessCode: summaryState.accessCode || resolvedOrderKey,
        sessionToken: customerSessionToken,
        items: orderItems,
        availableMenus,
        selectedBundlingPromoKey: activeBundlingPromo ? selectedBundlingPromoKey : '',
        selectedPromoKey: activeBundlingPromo ? selectedBundlingPromoKey : '',
        selectedPromoLabel,
        appliedPromo: activeBundlingPromo,
        discountAmount,
        subtotal,
        totalPrice,
      },
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#162031]">
      <div className="w-full overflow-hidden border-b border-[#eef1f5] bg-white shadow-[0_14px_34px_rgba(27,36,52,0.06)]">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <TopBarPelanggan
            title="Bop's Coffee & Eatery"
            subtitle=""
            badge="B"
            action={(
              <button
                type="button"
                onClick={handleBackToMenu}
                className="inline-flex items-center gap-2 rounded-[16px] border border-[#d7e0ee] bg-white px-4 py-2.5 text-sm font-semibold text-[#265F9C] transition hover:border-[#afc2e1] hover:bg-[#f7fbff]"
              >
                <FiArrowLeft className="h-4 w-4" />
                <span>Kembali</span>
              </button>
            )}
            className="border-b-0 px-0 md:px-0"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 pb-[300px] sm:px-6 sm:py-6 sm:pb-[300px] xl:pb-16 lg:px-8 lg:py-8">
        <div className="mt-4 grid gap-5 sm:mt-6 xl:mt-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-6">
          <main className="min-w-0 space-y-6">
            {cartError ? (
              <div className="rounded-[22px] border border-[#f3d4d4] bg-[#fff6f6] px-4 py-4 text-sm text-[#b44a4a]">
                {cartError}
              </div>
            ) : null}

            {promoError ? (
              <div className="rounded-[22px] border border-[#f3d9bf] bg-[#fff8ee] px-4 py-4 text-sm text-[#9a622a]">
                {promoError}
              </div>
            ) : null}

            {isCartLoading ? (
              <div className="rounded-[22px] border border-[#dbe6f6] bg-[#f2f7fc] px-4 py-4 text-sm font-medium text-[#265F9C]">
                Memuat data keranjang dari server...
              </div>
            ) : null}

            {isCartMutating ? (
              <div className="rounded-[22px] border border-[#dbe6f6] bg-[#f2f7fc] px-4 py-4 text-sm font-medium text-[#265F9C]">
                Menyimpan perubahan pesanan...
              </div>
            ) : null}

            <section className="rounded-[24px] border border-[#eef1f5] bg-white p-4 shadow-[0_20px_48px_rgba(27,36,52,0.08)] sm:rounded-[30px] sm:p-6 lg:p-8">
              <div className="flex items-start justify-between gap-3 sm:items-center">
                <div>
                  <p className="text-[20px] font-bold text-[#162031] sm:text-[22px]">
                    {recommendationState.title}
                  </p>
                  <p className="mt-1 text-sm text-[#7f8795]">
                    {recommendationState.description}
                  </p>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-[18px] bg-[#e8f1fc] text-[#265F9C] sm:h-11 sm:w-11 sm:rounded-2xl">
                  <FiShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>

              {recommendationMenus.length ? (
                <div className="-mx-1 mt-4 flex w-full max-w-full snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mt-5 sm:gap-4">
                  {recommendationMenus.map((menu) => (
                    <RecommendationCard
                      key={menu.id}
                      item={menu}
                      disabled={isCartLoading || isCartMutating}
                      onAdd={() => handleAddRecommendation(menu)}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-[20px] border border-dashed border-[#d7deeb] bg-[#fbfcfe] px-4 py-8 text-center text-sm leading-6 text-[#7f8795]">
                  {recommendationState.emptyMessage}
                </div>
              )}
            </section>

            <section className="rounded-[24px] border border-[#eef1f5] bg-white p-4 shadow-[0_20px_48px_rgba(27,36,52,0.08)] sm:rounded-[30px] sm:p-6 lg:p-8">
              <div className="flex items-start justify-between gap-3 sm:items-center">
                <div>
                  <p className="text-[22px] font-bold text-[#162031] sm:text-[24px]">Item Pesanan</p>
                  <p className="mt-1 text-sm text-[#7f8795]">
                    Di tahap ini item masih bisa ditambah atau dikurangi.
                  </p>
                </div>
                <span className="inline-flex w-fit shrink-0 rounded-full bg-[#e8f1fc] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#265F9C] sm:px-4 sm:text-xs sm:tracking-[0.18em]">
                  {selectedCount} item
                </span>
              </div>

              {orderItems.length ? (
                <div className={`mt-5 space-y-3 ${orderItems.length > 4 ? 'max-h-[310px] overflow-y-auto pr-1.5 pb-4 xl:pb-0 sm:max-h-[400px]' : ''}`}>
                  {orderItems.map((item) => (
                    <OrderItemRow
                      key={item.id}
                      item={item}
                      disabled={isCartLoading || isCartMutating}
                      onIncrease={() => handleUpdateQty(item.id, 1)}
                      onDecrease={() => handleUpdateQty(item.id, -1)}
                    />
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

          <aside className="min-w-0 fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#cbdcf2]/50 p-4 pb-safe shadow-[0_-10px_30px_rgba(27,36,52,0.06)] xl:relative xl:bottom-auto xl:left-auto xl:right-auto xl:z-0 xl:bg-transparent xl:border-t-0 xl:p-0 xl:shadow-none xl:sticky xl:top-6 xl:self-start">
            <section className="bg-transparent p-0 border-0 shadow-none rounded-none xl:rounded-[24px] xl:border xl:border-[#eef1f5] xl:bg-white xl:p-4 xl:shadow-[0_20px_48px_rgba(27,36,52,0.08)] sm:xl:rounded-[30px] sm:xl:p-6">
              <div className="bg-transparent p-0 border-0 shadow-none rounded-none xl:rounded-[22px] xl:border xl:border-[#e6edf6] xl:bg-white xl:px-4 xl:py-4 xl:shadow-[0_12px_28px_rgba(27,36,52,0.06)] sm:xl:rounded-[24px] sm:xl:px-5 sm:xl:py-5">
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#6f7b8c] xl:block hidden">
                  Ringkasan Pembayaran
                </p>
                <div className="xl:mt-5 mt-1 space-y-2.5 xl:space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Promo</span>
                    <span>{discountAmount ? `- ${formatCurrency(discountAmount)}` : '-'}</span>
                  </div>
                  {discountAmount > 0 ? (
                    <div className="rounded-[16px] bg-[#f7f9fc] px-3 py-2 text-xs font-medium text-[#265F9C]">
                      Promo aktif: {selectedPromoLabel || 'Promo pelanggan'}
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between border-t border-[#e6edf6] pt-2 xl:pt-3 text-base font-semibold text-[#162031]">
                    <span>Total Bayar</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleCheckout}
                disabled={!selectedCount || isCartLoading || isCartMutating || isPromoLoading}
                className="xl:mt-5 mt-3 w-full rounded-[20px] py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:xl:rounded-[22px] sm:xl:py-4 sm:xl:text-base"
              >
                Checkout
              </Button>
            </section>
          </aside>
        </div>
        <div className="h-10 w-full xl:hidden" />
      </div>
    </div>
  )
}

export default KeranjangPage
