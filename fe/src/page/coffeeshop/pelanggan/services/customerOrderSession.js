import { getCustomerOrderKey, normalizeCustomerOrderKey } from '../utils/customerOrderHelpers.js'

const ORDER_SESSION_STORAGE_KEY = 'coffeeshop_customer_order_session'
const ORDER_DRAFT_STORAGE_KEY = 'coffeeshop_customer_order_drafts'

const readStorageJson = (key, fallbackValue) => {
  if (typeof window === 'undefined') {
    return fallbackValue
  }

  try {
    const rawValue = window.localStorage.getItem(key)
    return rawValue ? JSON.parse(rawValue) : fallbackValue
  } catch {
    return fallbackValue
  }
}

const writeStorageJson = (key, value) => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(key, JSON.stringify(value))
}

const getStoredCustomerOrderSession = () =>
  readStorageJson(ORDER_SESSION_STORAGE_KEY, {})

const persistCustomerOrderSession = (value = {}) => {
  const sessionToken = String(value.sessionToken || '').trim()
  const orderKey = normalizeCustomerOrderKey(value.orderKey)

  writeStorageJson(ORDER_SESSION_STORAGE_KEY, {
    sessionToken,
    orderKey,
  })
}

const clearStoredCustomerOrderSession = () => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(ORDER_SESSION_STORAGE_KEY)
}

const getStoredCustomerOrderDraft = (orderKey) => {
  const normalizedKey = normalizeCustomerOrderKey(orderKey)
  const drafts = readStorageJson(ORDER_DRAFT_STORAGE_KEY, {})

  return normalizedKey ? drafts[normalizedKey] || {} : {}
}

const persistCustomerOrderDraft = (orderKey, draftValue = {}) => {
  const normalizedKey = normalizeCustomerOrderKey(orderKey || getCustomerOrderKey(draftValue))

  if (!normalizedKey) {
    return
  }

  const drafts = readStorageJson(ORDER_DRAFT_STORAGE_KEY, {})
  drafts[normalizedKey] = draftValue
  writeStorageJson(ORDER_DRAFT_STORAGE_KEY, drafts)
}

const clearStoredCustomerOrderDraft = (orderKey) => {
  const normalizedKey = normalizeCustomerOrderKey(orderKey)

  if (!normalizedKey) {
    return
  }

  const drafts = readStorageJson(ORDER_DRAFT_STORAGE_KEY, {})
  delete drafts[normalizedKey]
  writeStorageJson(ORDER_DRAFT_STORAGE_KEY, drafts)
}

export {
  clearStoredCustomerOrderDraft,
  clearStoredCustomerOrderSession,
  getStoredCustomerOrderDraft,
  getStoredCustomerOrderSession,
  persistCustomerOrderDraft,
  persistCustomerOrderSession,
}
