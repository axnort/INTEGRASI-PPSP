import {
  addToCustomerCartRequest,
  checkoutCustomerOrderRequest,
  confirmCustomerPaymentRequest,
  confirmCustomerDoneRequest,
  deleteCustomerCartItemRequest,
  getCustomerMenuRequest,
  getCustomerOrderStatusRequest,
  getCustomerPromosRequest,
  scanCustomerQrRequest,
  updateCustomerCartItemRequest,
  viewCustomerCartRequest,
} from '../../../../api/coffeeshop/customer-order-api.js'
import {
  getCustomerOrderKey,
  getJenisPenjualanLabel,
} from '../utils/customerOrderHelpers.js'

const toNumber = (value, fallbackValue = 0) => {
  const parsedValue = Number(value)
  return Number.isFinite(parsedValue) ? parsedValue : fallbackValue
}

const normalizeCategoryValue = (value) => String(value ?? '').trim().toLowerCase()
const resolveSectionId = (value) => {
  const normalizedValue = normalizeCategoryValue(value)

  if (normalizedValue.includes('minum')) {
    return 'drink'
  }

  if (normalizedValue.includes('promo')) {
    return 'promo'
  }

  return 'food'
}

const resolveSectionLabel = (value) => {
  const normalizedValue = normalizeCategoryValue(value)

  if (normalizedValue.includes('minum')) {
    return 'Minuman'
  }

  if (normalizedValue.includes('promo')) {
    return 'Promo'
  }

  return 'Makanan'
}

const normalizeTransaction = (value = {}) => {
  const resolvedOrderType = value.orderType || value.orderTypeValue || value.JENIS_PENJUALAN_KEY || 'dine_in'

  return {
    ...value,
    transactionId: value.transactionId ?? value.ID_TR_PENJUALAN ?? null,
    orderNumber: value.orderNumber ?? value.ORDER_NUMBER ?? '',
    customerName: value.customerName ?? value.NAMA_PEMBELI ?? '',
    orderType: resolvedOrderType,
    orderTypeLabel: value.orderTypeLabel ?? value.JENIS_PENJUALAN_LABEL ?? getJenisPenjualanLabel(resolvedOrderType),
    address: value.address ?? value.ALAMAT_PEMBELI ?? '',
    downPayment: toNumber(value.downPayment ?? value.DP_PENJUALAN),
    paymentMethod: value.paymentMethod ?? value.METODE_BAYAR ?? '',
    statusPenjualan: value.statusPenjualan ?? value.STATUS_TR_PENJUALAN ?? 'draft',
    totalPrice: toNumber(value.totalPrice ?? value.TOTAL_PENJUALAN),
    discountAmount: toNumber(value.discountAmount ?? value.POTONGAN_DISKON),
    sessionToken: String(value.sessionToken ?? value.session_token ?? '').trim(),
    orderKey: getCustomerOrderKey(value),
    accessCode: getCustomerOrderKey(value),
  }
}

const normalizeMenuItem = (value = {}) => {
  const categoryLabel = value.KATEGORI_MENU || value.category || value.sectionLabel || ''
  const sectionId = resolveSectionId(categoryLabel)
  const sectionLabel = resolveSectionLabel(categoryLabel)
  const id = String(value.ID_MENU_COFFEESHOP ?? value.id ?? value.menuId ?? '').trim()

  return {
    ...value,
    id,
    menuId: id,
    name: value.NAMA_MENU_COFFEESHOP ?? value.name ?? value.title ?? 'Menu',
    title: value.NAMA_MENU_COFFEESHOP ?? value.title ?? value.name ?? 'Menu',
    caption: value.description ?? value.caption ?? '',
    subtitle: sectionLabel,
    sectionId,
    sectionLabel,
    type: categoryLabel,
    groupLabel: sectionLabel,
    image: value.LINK_FOTO_MENU ?? value.image ?? value.foto ?? '',
    price: toNumber(value.HARGA_FINAL ?? value.price ?? value.HARGA_JUAL_MENU),
    stockAvailable: toNumber(value.STOK_TERSEDIA ?? value.stockAvailable, 0),
    qtyInCart: toNumber(value.QTY_DI_CART ?? value.qtyInCart, 0),
  }
}

const normalizeCartItem = (value = {}) => {
  const menuItem = normalizeMenuItem(value)

  return {
    ...menuItem,
    cartItemId: String(value.ID_KERANJANG ?? value.cartItemId ?? '').trim(),
    qty: toNumber(value.JML_ITEM_KERANJANG ?? value.JML_ITEM_PENJUALAN ?? value.qty, 0),
    price: toNumber(value.HARGA_FINAL ?? value.HARGA_SATUAN ?? value.price ?? value.HARGA_JUAL_MENU),
    lineTotal: toNumber(value.SUBTOTAL_KERANJANG ?? value.SUBTOTAL_PENJUALAN ?? value.lineTotal),
  }
}

const normalizePromo = (value = {}) => ({
  ...value,
  title: value.title || value.namaPromo || 'Promo pelanggan',
  image: value.image || value.foto || '',
  discountAmount: toNumber(value.discountAmount),
  hargaPromo: value.hargaPromo !== null && value.hargaPromo !== undefined
    ? toNumber(value.hargaPromo)
    : null,
  hargaNormal: value.hargaNormal !== null && value.hargaNormal !== undefined
    ? toNumber(value.hargaNormal)
    : null,
  persenDiskon: value.persenDiskon !== null && value.persenDiskon !== undefined
    ? toNumber(value.persenDiskon)
    : null,
  eligible: Boolean(value.eligible),
  menuIds: Array.isArray(value.menuIds) ? value.menuIds.map((item) => String(item)) : [],
  menuNames: Array.isArray(value.menuNames) ? value.menuNames : [],
  missingMenuNames: Array.isArray(value.missingMenuNames) ? value.missingMenuNames : [],
})

const normalizeSummary = (value = {}) => ({
  totalQuantity: toNumber(value.total_item ?? value.totalQuantity, 0),
  subtotal: toNumber(value.subtotal ?? value.total_pembayaran),
  discountAmount: toNumber(value.potongan_diskon ?? value.discountAmount),
  totalPrice: toNumber(value.total_pembayaran ?? value.totalPrice),
})

const mergeBootstrapResponse = (menuPayload = {}, cartPayload = {}) => {
  const transaction = normalizeTransaction(menuPayload.transaksi || cartPayload.transaksi || {})
  const menuItems = Array.isArray(menuPayload.menu) ? menuPayload.menu.map(normalizeMenuItem) : []
  const cartItems = Array.isArray(cartPayload.items) ? cartPayload.items.map(normalizeCartItem) : []
  const summary = normalizeSummary(cartPayload.summary || {})

  return {
    ...transaction,
    outletName: "Bop's Coffee & Eatery",
    openHours: 'Buka hari ini',
    tableNumber: 0,
    accessCode: transaction.accessCode,
    menuItems,
    cartItems,
    subtotal: summary.subtotal,
    discountAmount: summary.discountAmount,
    totalPrice: summary.totalPrice,
    totalQuantity: summary.totalQuantity,
  }
}

const normalizeCartResponse = (payload = {}) => {
  const transaction = normalizeTransaction(payload.transaksi || {})
  const cartItems = Array.isArray(payload.items) ? payload.items.map(normalizeCartItem) : []
  const summary = normalizeSummary(payload.summary || {})

  return {
    ...transaction,
    cartItems,
    hasCartSnapshot: true,
    subtotal: summary.subtotal,
    discountAmount: summary.discountAmount,
    totalPrice: summary.totalPrice,
    totalQuantity: summary.totalQuantity,
  }
}

const normalizeCheckoutResponse = (payload = {}) => {
  const transaction = normalizeTransaction(payload.transaksi || {})
  const items = Array.isArray(payload.detail_penjualan)
    ? payload.detail_penjualan.map(normalizeCartItem)
    : []
  const summary = normalizeSummary(payload.summary || {})
  const appliedPromo = payload.promo ? normalizePromo(payload.promo) : null

  return {
    ...transaction,
    items,
    appliedPromo,
    selectedPromoLabel: appliedPromo?.title || '',
    totalQuantity: summary.totalQuantity,
    subtotal: summary.subtotal,
    discountAmount: summary.discountAmount,
    totalPrice: summary.totalPrice,
  }
}

const buildCartItemPayload = (menuId, quantity, extraValue = {}) => ({
  ID_MENU_COFFEESHOP: Number(menuId),
  JML_ITEM_KERANJANG: Number(quantity),
  ...extraValue,
})

const buildCheckoutPayload = ({
  customerName,
  paymentMethod,
  orderType,
  address,
  scheduledDate,
  downPayment,
  promoId,
  promoJenis,
} = {}) => ({
  NAMA_PEMBELI: customerName || '',
  METODE_BAYAR: paymentMethod || 'Bayar di Kasir',
  JENIS_PENJUALAN: orderType === 'pre_order' ? 'pre order' : 'dine in',
  ALAMAT_PEMBELI: address || '',
  TGL_PEMESANAN: scheduledDate || '',
  DP_PENJUALAN: toNumber(downPayment),
  PROMO_ID: promoId || undefined,
  PROMO_JENIS: promoJenis || undefined,
})

const startOrder = async (accessCode = '', sessionToken = '') => {
  if (sessionToken) {
    const [menuResponse, cartResponse] = await Promise.all([
      getCustomerMenuRequest({ available_only: 0 }, sessionToken),
      viewCustomerCartRequest(sessionToken),
    ])

    return {
      ...mergeBootstrapResponse(menuResponse.payload.data, cartResponse.payload.data),
      accessCode: accessCode || getCustomerOrderKey(menuResponse.payload.data?.transaksi || {}),
    }
  }

  const scanResponse = await scanCustomerQrRequest({})
  const nextSessionToken = scanResponse.sessionToken
  const [menuResponse, cartResponse] = await Promise.all([
    getCustomerMenuRequest({ available_only: 0 }, nextSessionToken),
    viewCustomerCartRequest(nextSessionToken),
  ])

  return {
    ...mergeBootstrapResponse(menuResponse.payload.data, cartResponse.payload.data),
    accessCode: accessCode || getCustomerOrderKey(scanResponse.payload.data?.transaksi || {}),
  }
}

const viewCart = async (sessionToken) => {
  const response = await viewCustomerCartRequest(sessionToken)
  return normalizeCartResponse(response.payload.data)
}

const getCustomerPromos = async (sessionToken) => {
  const response = await getCustomerPromosRequest(sessionToken)
  const payload = response.payload.data || {}

  return {
    ...normalizeTransaction(payload.transaksi || {}),
    promos: Array.isArray(payload.promos) ? payload.promos.map(normalizePromo) : [],
    summary: normalizeSummary(payload.summary || {}),
  }
}

const addToCart = async (payload, sessionToken) => {
  const response = await addToCustomerCartRequest(payload, sessionToken)
  return normalizeCartResponse(response.payload.data)
}

const updateCartItem = async (cartItemId, payload, sessionToken) => {
  const response = await updateCustomerCartItemRequest(cartItemId, payload, sessionToken)
  return normalizeCartResponse(response.payload.data)
}

const deleteFromCart = async (cartItemId, sessionToken) => {
  const response = await deleteCustomerCartItemRequest(cartItemId, sessionToken)
  return normalizeCartResponse(response.payload.data)
}

const checkoutOrder = async (payload, sessionToken) => {
  const response = await checkoutCustomerOrderRequest(payload, sessionToken)
  return normalizeCheckoutResponse(response.payload.data)
}

const getCustomerOrderStatus = async (sessionToken) => {
  const response = await getCustomerOrderStatusRequest(sessionToken)
  const payload = response.payload.data || {}

  if (Array.isArray(payload.items) && payload.items.length) {
    return normalizeCartResponse(payload)
  }

  return normalizeCheckoutResponse(payload)
}

const confirmCustomerPayment = async (payload, sessionToken) => {
  const response = await confirmCustomerPaymentRequest(payload, sessionToken)
  return normalizeCheckoutResponse(response.payload.data)
}

const confirmCustomerDone = async (sessionToken) => {
  const response = await confirmCustomerDoneRequest({}, sessionToken)
  return normalizeCheckoutResponse(response.payload.data)
}

export {
  addToCart,
  buildCartItemPayload,
  buildCheckoutPayload,
  checkoutOrder,
  confirmCustomerPayment,
  confirmCustomerDone,
  deleteFromCart,
  getCustomerOrderStatus,
  getCustomerPromos,
  startOrder,
  updateCartItem,
  viewCart,
}
