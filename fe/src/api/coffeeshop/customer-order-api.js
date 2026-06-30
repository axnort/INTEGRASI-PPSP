import apiClient, { getHeaders } from './api-client.js'
import { CUSTOMER_ORDER_BASE_PATHNAME } from './api-routes.js'

const getObject = (value) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}

const extractFirstValidationMessage = (payload) => {
  const errors = payload?.errors

  if (!errors || typeof errors !== 'object') {
    return ''
  }

  for (const value of Object.values(errors)) {
    if (Array.isArray(value) && value.length) {
      return String(value[0] ?? '').trim()
    }

    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
  }

  return ''
}

const resolveSessionToken = (payload, headers = {}) => {
  const transaction = getObject(getObject(payload?.data).transaksi)

  return String(
    headers['x-session-token']
    || headers['X-Session-Token']
    || transaction.session_token
    || transaction.sessionToken
    || '',
  ).trim()
}

const createCustomerOrderError = (payload, status = 0) => {
  const error = new Error(
    extractFirstValidationMessage(payload) || payload?.message || 'Terjadi kesalahan sistem.',
  )
  error.status = status
  error.data = payload
  return error
}

const attachSessionToken = (requestMethod, body, sessionToken) => {
  if (!sessionToken) {
    return body
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    body.append('session_token', sessionToken)
    return body
  }

  return {
    ...(typeof body === 'object' && body !== null ? body : {}),
    session_token: sessionToken,
  }
}

const requestCustomerOrder = async (
  path,
  { method = 'GET', body, params, sessionToken } = {},
) => {
  const requestMethod = String(method || 'GET').toUpperCase()
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const requestConfig = {
    url: `${CUSTOMER_ORDER_BASE_PATHNAME}${path}`,
    method: requestMethod,
    headers: getHeaders({
      withJson: !isFormData && requestMethod !== 'GET',
      body,
    }),
  }

  if (requestMethod === 'GET') {
    requestConfig.params = {
      ...(params ?? {}),
      ...(sessionToken ? { session_token: sessionToken } : {}),
    }
  } else {
    requestConfig.data = attachSessionToken(requestMethod, body, sessionToken)
  }

  const response = await apiClient.request(requestConfig)
  const payload = response?.data ?? {}

  if (payload?.success === false) {
    throw createCustomerOrderError(payload, response?.status ?? 0)
  }

  return {
    payload,
    sessionToken: resolveSessionToken(payload, response?.headers ?? {}),
  }
}

const scanCustomerQrRequest = (body, sessionToken) =>
  requestCustomerOrder('/scan-qr', {
    method: 'POST',
    body,
    sessionToken,
  })

const getCustomerMenuRequest = (params, sessionToken) =>
  requestCustomerOrder('/menu', {
    method: 'GET',
    params,
    sessionToken,
  })

const viewCustomerCartRequest = (sessionToken) =>
  requestCustomerOrder('/cart', {
    method: 'GET',
    sessionToken,
  })

const getCustomerPromosRequest = (sessionToken) =>
  requestCustomerOrder('/promos', {
    method: 'GET',
    sessionToken,
  })

const getCustomerOrderStatusRequest = (sessionToken) =>
  requestCustomerOrder('/status', {
    method: 'GET',
    sessionToken,
  })

const addToCustomerCartRequest = (body, sessionToken) =>
  requestCustomerOrder('/cart', {
    method: 'POST',
    body,
    sessionToken,
  })

const updateCustomerCartItemRequest = (cartItemId, body, sessionToken) =>
  requestCustomerOrder(`/cart/${encodeURIComponent(cartItemId)}`, {
    method: 'PATCH',
    body,
    sessionToken,
  })

const deleteCustomerCartItemRequest = (cartItemId, sessionToken) =>
  requestCustomerOrder(`/cart/${encodeURIComponent(cartItemId)}`, {
    method: 'DELETE',
    body: {},
    sessionToken,
  })

const checkoutCustomerOrderRequest = (body, sessionToken) =>
  requestCustomerOrder('/checkout', {
    method: 'POST',
    body,
    sessionToken,
  })

const confirmCustomerPaymentRequest = (body, sessionToken) =>
  requestCustomerOrder('/confirm-payment', {
    method: 'POST',
    body,
    sessionToken,
  })

const confirmCustomerDoneRequest = (body, sessionToken) =>
  requestCustomerOrder('/confirm-done', {
    method: 'POST',
    body,
    sessionToken,
  })

export {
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
}
