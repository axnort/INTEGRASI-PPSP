import { useEffect, useRef, useState } from 'react'

const RECAPTCHA_SCRIPT_ID = 'google-recaptcha-script'

const loadRecaptchaScript = () =>
  new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Browser tidak tersedia untuk memuat reCAPTCHA.'))
      return
    }

    if (window.grecaptcha?.render) {
      resolve(window.grecaptcha)
      return
    }

    const existingScript = document.getElementById(RECAPTCHA_SCRIPT_ID)

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.grecaptcha))
      existingScript.addEventListener('error', () => reject(new Error('Gagal memuat script reCAPTCHA.')))
      return
    }

    const script = document.createElement('script')
    script.id = RECAPTCHA_SCRIPT_ID
    script.src = 'https://www.google.com/recaptcha/api.js?render=explicit'
    script.async = true
    script.defer = true
    script.onload = () => resolve(window.grecaptcha)
    script.onerror = () => reject(new Error('Gagal memuat script reCAPTCHA.'))
    document.head.appendChild(script)
  })

function RecaptchaWidget({
  siteKey,
  resetKey = 0,
  onTokenChange,
  onLoadError,
}) {
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (!siteKey) {
      const message = 'Site key reCAPTCHA belum dikonfigurasi.'
      setStatusMessage(message)
      onLoadError?.(message)
      return
    }

    let cancelled = false

    loadRecaptchaScript()
      .then((grecaptcha) => {
        if (cancelled || !containerRef.current || !grecaptcha?.render) {
          return
        }

        if (widgetIdRef.current !== null) {
          grecaptcha.reset(widgetIdRef.current)
          return
        }

        widgetIdRef.current = grecaptcha.render(containerRef.current, {
          sitekey: siteKey,
          callback: (token) => onTokenChange?.(token),
          'expired-callback': () => onTokenChange?.(''),
          'error-callback': () => {
            const message = 'Verifikasi reCAPTCHA gagal. Coba muat ulang halaman.'
            setStatusMessage(message)
            onLoadError?.(message)
            onTokenChange?.('')
          },
        })

        setStatusMessage('')
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        const message = error?.message || 'Gagal memuat reCAPTCHA.'
        setStatusMessage(message)
        onLoadError?.(message)
      })

    return () => {
      cancelled = true
    }
  }, [onLoadError, onTokenChange, siteKey])

  useEffect(() => {
    if (widgetIdRef.current === null || !window.grecaptcha?.reset) {
      return
    }

    window.grecaptcha.reset(widgetIdRef.current)
    onTokenChange?.('')
  }, [onTokenChange, resetKey])

  return (
    <div className="space-y-2">
      <div ref={containerRef} />
      {statusMessage ? (
        <p className="text-sm text-[#bf4a4a]">{statusMessage}</p>
      ) : null}
    </div>
  )
}

export default RecaptchaWidget
