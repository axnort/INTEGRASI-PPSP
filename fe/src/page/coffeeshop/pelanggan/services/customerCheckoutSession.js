import {
  getCustomerOrderKey,
  isJenisPenjualanPreOrder,
  normalizeCustomerOrderKey,
  normalizeStatusTrPenjualan,
} from '../utils/customerOrderHelpers.js'

const CHECKOUT_STORAGE_KEY = 'coffeeshop_customer_checkout_sessions'
const FINAL_STATUSES = new Set(['done', 'selesai', 'rejected', 'expired'])

const readStorageJson = (fallbackValue) => {
  if (typeof window === 'undefined') {
    return fallbackValue
  }

  try {
    const rawValue = window.localStorage.getItem(CHECKOUT_STORAGE_KEY)
    return rawValue ? JSON.parse(rawValue) : fallbackValue
  } catch {
    return fallbackValue
  }
}

const writeStorageJson = (value) => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(value))
}

const readCheckoutState = () =>
  readStorageJson({
    active: {},
    completed: {},
    latest: null,
  })

const isCompletedCheckoutSession = (value = {}) => {
  const normalizedStatus = normalizeStatusTrPenjualan(value.statusPenjualan || value.status)

  if (FINAL_STATUSES.has(normalizedStatus)) {
    return true
  }

  return !isJenisPenjualanPreOrder(value) && ['paid'].includes(normalizedStatus)
}

const persistCustomerCheckoutSession = (value = {}) => {
  const checkoutState = readCheckoutState()
  const orderKey = normalizeCustomerOrderKey(getCustomerOrderKey(value))

  if (!orderKey) {
    checkoutState.latest = value
    writeStorageJson(checkoutState)
    return
  }

  if (isCompletedCheckoutSession(value)) {
    delete checkoutState.active[orderKey]
    checkoutState.completed[orderKey] = value
  } else {
    checkoutState.active[orderKey] = value
  }

  checkoutState.latest = value
  writeStorageJson(checkoutState)
}

const getStoredCustomerCheckoutSession = (orderKey = '') => {
  const checkoutState = readCheckoutState()
  const normalizedKey = normalizeCustomerOrderKey(orderKey)

  if (!normalizedKey) {
    return checkoutState.latest || {}
  }

  return checkoutState.active[normalizedKey]
    || checkoutState.completed[normalizedKey]
    || {}
}

const getStoredActiveCustomerCheckoutSession = (orderKey = '') => {
  const checkoutState = readCheckoutState()
  const normalizedKey = normalizeCustomerOrderKey(orderKey)

  if (!normalizedKey) {
    return checkoutState.latest && !isCompletedCheckoutSession(checkoutState.latest)
      ? checkoutState.latest
      : null
  }

  return checkoutState.active[normalizedKey] || null
}

const getStoredCompletedCustomerCheckoutSession = (orderKey = '') => {
  const checkoutState = readCheckoutState()
  const normalizedKey = normalizeCustomerOrderKey(orderKey)

  if (!normalizedKey) {
    return checkoutState.latest && isCompletedCheckoutSession(checkoutState.latest)
      ? checkoutState.latest
      : null
  }

  return checkoutState.completed[normalizedKey] || null
}

export {
  getStoredActiveCustomerCheckoutSession,
  getStoredCompletedCustomerCheckoutSession,
  getStoredCustomerCheckoutSession,
  persistCustomerCheckoutSession,
}
