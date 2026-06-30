const COFFEESHOP_AUTH_STORAGE_KEY = 'coffeeshop_auth_session'
const COFFEESHOP_AUTH_TOKEN_STORAGE_KEY = 'coffeeshop_auth_token'
const FORGOT_PASSWORD_EMAIL_STORAGE_KEY = 'coffeeshop_forgot_password_email'

const toObject = (value) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}

const isUsableToken = (value) =>
  typeof value === 'string' && value.trim() !== '' && value.trim() !== '[object Object]'

const resolveTokenPayload = (payload = {}) => {
  const normalizedPayload = toObject(payload)

  if (typeof normalizedPayload.access_token === 'string' && normalizedPayload.access_token.trim()) {
    return normalizedPayload
  }

  const nestedToken = toObject(normalizedPayload.token)

  if (typeof nestedToken.access_token === 'string' && nestedToken.access_token.trim()) {
    return nestedToken
  }

  return {}
}

const normalizeSession = (payload = {}, fallbackToken = '') => {
  const normalizedPayload = toObject(payload)
  const normalizedData = toObject(normalizedPayload.data)
  const tokenPayload = resolveTokenPayload(normalizedPayload)
  const dataTokenPayload = resolveTokenPayload(normalizedData)
  const access =
    toObject(normalizedPayload.access).role
      ? toObject(normalizedPayload.access)
      : toObject(normalizedData.access)
  const actor =
    toObject(normalizedPayload.actor).id
      ? toObject(normalizedPayload.actor)
      : toObject(normalizedPayload.user).id
        ? toObject(normalizedPayload.user)
        : toObject(normalizedData.actor).id
          ? toObject(normalizedData.actor)
          : toObject(normalizedData.user).id
          ? toObject(normalizedData.user)
            : normalizedData
  const token = String(
    tokenPayload.access_token
    || dataTokenPayload.access_token
    || normalizedPayload.access_token
    || normalizedData.access_token
    || normalizedPayload.token
    || normalizedData.token
    || fallbackToken
    || '',
  ).trim()
  const tokenType = String(
    tokenPayload.token_type
    || dataTokenPayload.token_type
    || normalizedPayload.token_type
    || normalizedData.token_type
    || '',
  ).trim()
  const expiresAt = String(
    tokenPayload.expires_at
    || dataTokenPayload.expires_at
    || normalizedPayload.expires_at
    || normalizedData.expires_at
    || '',
  ).trim()
  const role = String(
    access.role
    || normalizedPayload.role
    || actor.role
    || '',
  ).trim()

  return {
    token,
    tokenType,
    expiresAt,
    role,
    access,
    actor,
    payload: normalizedPayload,
  }
}

const persistAuthSession = (payload = {}, fallbackToken = '') => {
  if (typeof window === 'undefined') {
    return normalizeSession(payload, fallbackToken)
  }

  const session = normalizeSession(payload, fallbackToken)

  window.localStorage.setItem(COFFEESHOP_AUTH_STORAGE_KEY, JSON.stringify(session))

  if (session.token) {
    window.localStorage.setItem(COFFEESHOP_AUTH_TOKEN_STORAGE_KEY, session.token)
  } else {
    window.localStorage.removeItem(COFFEESHOP_AUTH_TOKEN_STORAGE_KEY)
  }

  return session
}

const readStoredAuthSession = () => {
  if (typeof window === 'undefined') {
    return null
  }

  const rawSession = window.localStorage.getItem(COFFEESHOP_AUTH_STORAGE_KEY)

  if (!rawSession) {
    return null
  }

  try {
    return normalizeSession(JSON.parse(rawSession))
  } catch {
    return null
  }
}

const getStoredAuthToken = () => {
  if (typeof window === 'undefined') {
    return ''
  }

  const directToken = String(
    window.localStorage.getItem(COFFEESHOP_AUTH_TOKEN_STORAGE_KEY) || '',
  ).trim()

  if (isUsableToken(directToken)) {
    return directToken
  }

  return String(readStoredAuthSession()?.token || '').trim()
}

const clearStoredAuthSession = () => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(COFFEESHOP_AUTH_STORAGE_KEY)
  window.localStorage.removeItem(COFFEESHOP_AUTH_TOKEN_STORAGE_KEY)
}

const getDefaultPathForRole = (role = '') => {
  switch (String(role ?? '').trim().toLowerCase()) {
    case 'guru_pendamping':
      return '/coffeeshop/penilaian/input'
    case 'guru_koordinator':
      return '/coffeeshop/penilaian/daftar'
    case 'kasir':
      return '/coffeeshop/inventaris/log'
    case 'kitchen':
    case 'barista':
    case 'waiter':
      return '/coffeeshop/presensi'
    default:
      return '/coffeeshop/dashboard'
  }
}

export {
  COFFEESHOP_AUTH_STORAGE_KEY,
  COFFEESHOP_AUTH_TOKEN_STORAGE_KEY,
  FORGOT_PASSWORD_EMAIL_STORAGE_KEY,
  clearStoredAuthSession,
  getDefaultPathForRole,
  getStoredAuthToken,
  normalizeSession,
  persistAuthSession,
  readStoredAuthSession,
}
