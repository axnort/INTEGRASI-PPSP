import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  changePassword,
  exchangeToken,
  login as loginRequest,
  logout as logoutRequest,
  me as meRequest,
} from '../api/coffeeshop/auth-service.js'
import {
  clearStoredAuthSession,
  getStoredAuthToken,
  persistAuthSession,
  readStoredAuthSession,
} from '../api/coffeeshop/auth-session.js'
import { useAuth } from './AuthContext.jsx'

if (typeof window !== 'undefined') {
  window.dialogClassName = ''
  window.closeButtonClassName = ''
}

const CoffeeshopAuthContext = createContext(undefined)

const getSdmToken = () => {
  if (typeof window === 'undefined') return ''
  return String(window.localStorage.getItem('token') || '').trim()
}

const CoffeeshopAuthProvider = ({ children }) => {
  const {
    user: sdmUser,
    loading: sdmLoading,
    activeRole: sdmActiveRole,
  } = useAuth()
  const [session, setSession] = useState(() => readStoredAuthSession())
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('')
  const [error, setError] = useState(null)
  const syncRequestId = useRef(0)
  const hasSdmUser = Boolean(sdmUser?.nip_karyawan)

  const setNextSession = useCallback((nextSession) => {
    startTransition(() => {
      setSession(nextSession)
    })
  }, [])

  const logout = async () => {
    const token = getStoredAuthToken()

    try {
      if (token) {
        await logoutRequest(token)
      }
    } finally {
      clearStoredAuthSession()
      setNextSession(null)
      setSource('')
      setError(null)
    }
  }

  const refreshSession = useCallback(async (tokenOverride = '') => {
    const token = String(tokenOverride || getStoredAuthToken() || '').trim()

    if (!token) {
      clearStoredAuthSession()
      setNextSession(null)
      setSource('')
      return null
    }

    try {
      const payload = await meRequest(token)
      const nextSession = persistAuthSession(payload, token)
      setNextSession(nextSession)
      return nextSession
    } catch (refreshError) {
      clearStoredAuthSession()
      setNextSession(null)
      throw refreshError
    }
  }, [setNextSession])

  const login = async (credentials) => {
    const payload = await loginRequest(credentials)
    const nextSession = persistAuthSession(payload)
    setNextSession(nextSession)
    setSource('coffeeshop')
    setError(null)
    return nextSession
  }

  const updatePassword = async (body) => {
    const token = getStoredAuthToken()
    return changePassword({
      token,
      body,
    })
  }

  const synchronizeSession = useCallback(async ({ preferSdm = false } = {}) => {
    const requestId = ++syncRequestId.current
    setLoading(true)
    setError(null)

    try {
      const sdmToken = getSdmToken()

      if (preferSdm && sdmToken) {
        const exchangePayload = await exchangeToken(sdmToken)
        const nextSession = persistAuthSession(exchangePayload)

        if (requestId === syncRequestId.current) {
          setNextSession(nextSession)
          setSource('sdm')
        }

        return nextSession
      }

      const coffeeshopToken = getStoredAuthToken()

      if (!coffeeshopToken) {
        clearStoredAuthSession()

        if (requestId === syncRequestId.current) {
          setNextSession(null)
          setSource('')
        }

        return null
      }

      const nextSession = await refreshSession(coffeeshopToken)

      if (requestId === syncRequestId.current) {
        setSource('coffeeshop')
      }

      return nextSession
    } catch (syncError) {
      clearStoredAuthSession()

      if (requestId === syncRequestId.current) {
        setNextSession(null)
        setSource('')
        setError(syncError)
      }

      return null
    } finally {
      if (requestId === syncRequestId.current) {
        setLoading(false)
      }
    }
  }, [refreshSession, setNextSession])

  useEffect(() => {
    if (sdmLoading) {
      return
    }

    const timerId = window.setTimeout(() => {
      void synchronizeSession({
        preferSdm: hasSdmUser && Boolean(getSdmToken()),
      })
    }, 0)

    return () => {
      window.clearTimeout(timerId)
      syncRequestId.current += 1
    }
  }, [
    hasSdmUser,
    sdmActiveRole?.id_jabatan,
    sdmLoading,
    synchronizeSession,
  ])

  const value = {
    session,
    user: session?.actor ?? null,
    actor: session?.actor ?? null,
    access: session?.access ?? {},
    role: session?.role ?? '',
    token: session?.token ?? '',
    loading,
    source,
    error,
    isAuthenticated: Boolean(session?.token),
    login,
    logout,
    refreshSession,
    synchronizeSession,
    changePassword: updatePassword,
  }

  return (
    <CoffeeshopAuthContext.Provider value={value}>
      {children}
    </CoffeeshopAuthContext.Provider>
  )
}

const useCoffeeshopAuth = () => {
  const context = useContext(CoffeeshopAuthContext)

  if (!context) {
    throw new Error('useCoffeeshopAuth must be used within CoffeeshopAuthProvider.')
  }

  return context
}

export {
  CoffeeshopAuthProvider,
  useCoffeeshopAuth,
}
