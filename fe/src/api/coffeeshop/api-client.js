const API_URL =
  import.meta.env.VITE_API_URL
  || import.meta.env.API_URL
  || 'http://127.0.0.1:8000/api'

const AUTH_TOKEN_STORAGE_KEYS = [
  'coffeeshop_auth_token',
]
const AUTH_SESSION_STORAGE_KEYS = ['coffeeshop_auth_session']

const isUsableToken = (value) =>
  typeof value === 'string' && value.trim() !== '' && value.trim() !== '[object Object]'

const getStoredAuthToken = () => {
  if (typeof window === 'undefined') {
    return null
  }

  for (const key of AUTH_TOKEN_STORAGE_KEYS) {
    const value = window.localStorage.getItem(key)

    if (isUsableToken(value)) {
      return value.trim()
    }
  }

  for (const key of AUTH_SESSION_STORAGE_KEYS) {
    const rawSession = window.localStorage.getItem(key)

    if (!rawSession) {
      continue
    }

    try {
      const parsedSession = JSON.parse(rawSession)
      const resolvedToken = String(parsedSession?.token || '').trim()

      if (isUsableToken(resolvedToken)) {
        return resolvedToken
      }
    } catch {
      // Abaikan session yang tidak bisa diparse.
    }
  }

  return null
}

const clearStoredAuthSession = () => {
  if (typeof window === 'undefined') {
    return
  }

  for (const key of AUTH_TOKEN_STORAGE_KEYS) {
    window.localStorage.removeItem(key)
  }

  for (const key of AUTH_SESSION_STORAGE_KEYS) {
    window.localStorage.removeItem(key)
  }
}

const getHeaders = ({
  token,
  withJson = true,
  headers: customHeaders = {},
  body,
} = {}) => {
  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  }

  if (withJson && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if ((!withJson || isFormData) && headers['Content-Type']) {
    delete headers['Content-Type']
  }

  const resolvedToken = token ?? getStoredAuthToken()

  if (resolvedToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${resolvedToken}`
  }

  return headers
}

const appendQueryParams = (url, params = {}) => {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          searchParams.append(key, item)
        }
      })
      return
    }

    searchParams.append(key, value)
  })

  const queryString = searchParams.toString()

  if (!queryString) {
    return url
  }

  return `${url}${url.includes('?') ? '&' : '?'}${queryString}`
}

const resolveUrl = (url, baseURL) => {
  if (/^https?:\/\//i.test(url)) {
    return url
  }

  if (baseURL === '') {
    return url
  }

  const resolvedBaseUrl = String(baseURL ?? API_URL).replace(/\/$/, '')
  const normalizedUrl = String(url ?? '').replace(/^\//, '')

  return `${resolvedBaseUrl}/${normalizedUrl}`
}

const extractFirstValidationMessage = (payload) => {
  const errors = payload?.errors

  if (!errors || typeof errors !== 'object') {
    return ''
  }

  for (const value of Object.values(errors)) {
    if (Array.isArray(value) && value.length > 0) {
      return String(value[0] ?? '').trim()
    }

    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
  }

  return ''
}

const headersToObject = (headers) => {
  const result = {}

  headers.forEach((value, key) => {
    result[key] = value
  })

  return result
}

const parseResponseData = async (response) => {
  if (response.status === 204 || response.status === 205) {
    return null
  }

  const contentType = response.headers.get('content-type') || ''

  if (contentType.includes('application/json')) {
    return response.json()
  }

  const text = await response.text()

  return text ? text : null
}

const createRequestError = ({ response, payload, headers }) => {
  const error = new Error(
    extractFirstValidationMessage(payload)
      || payload?.message
      || response.statusText
      || 'Terjadi kesalahan sistem.',
  )

  error.status = response.status ?? 0
  error.data = payload
  error.headers = headers

  return error
}

const request = async (config = {}) => {
  const requestMethod = String(config.method || 'GET').toUpperCase()
  const requestBody = config.data ?? config.body
  const isFormData =
    typeof FormData !== 'undefined' && requestBody instanceof FormData
  const resolvedHeaders = config.headers
    ?? getHeaders({
      withJson: requestMethod !== 'GET' && requestMethod !== 'HEAD' && !isFormData,
      body: requestBody,
    })

  const finalUrl = appendQueryParams(
    resolveUrl(config.url || '', config.baseURL),
    config.params,
  )

  const requestInit = {
    method: requestMethod,
    headers: resolvedHeaders,
  }

  if (requestMethod !== 'GET' && requestMethod !== 'HEAD' && requestBody !== undefined) {
    requestInit.body =
      isFormData
      || typeof requestBody === 'string'
      || requestBody instanceof Blob
        ? requestBody
        : JSON.stringify(requestBody)
  }

  const response = await fetch(finalUrl, requestInit)
  const payload = await parseResponseData(response)
  const responseHeaders = headersToObject(response.headers)

  if (response.status === 401) {
    clearStoredAuthSession()
  }

  if (!response.ok || payload?.status === false || payload?.success === false) {
    throw createRequestError({
      response,
      payload,
      headers: responseHeaders,
    })
  }

  return {
    data: payload,
    headers: responseHeaders,
    status: response.status,
  }
}

const apiClient = {
  request,
  get: (url, config = {}) => request({ ...config, method: 'GET', url }),
  delete: (url, config = {}) => request({ ...config, method: 'DELETE', url }),
  post: (url, data, config = {}) => request({ ...config, data, method: 'POST', url }),
  put: (url, data, config = {}) => request({ ...config, data, method: 'PUT', url }),
  patch: (url, data, config = {}) => request({ ...config, data, method: 'PATCH', url }),
}

export {
  API_URL,
  apiClient,
  clearStoredAuthSession,
  getHeaders,
  getStoredAuthToken,
}

export default apiClient
