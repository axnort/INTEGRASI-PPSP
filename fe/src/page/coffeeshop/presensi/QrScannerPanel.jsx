import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Button from '../../../components/ui/Button.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import {
  Html5Qrcode,
  Html5QrcodeScannerState,
  Html5QrcodeSupportedFormats,
} from 'html5-qrcode'

const SCANNER_CONFIG = {
  fps: 10,
  qrbox: (viewfinderWidth, viewfinderHeight) => {
    const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight);
    const qrboxSize = Math.max(200, Math.floor(minEdgeSize * 0.7));
    return { width: qrboxSize, height: qrboxSize };
  },
}

const resolveCameraErrorMessage = (error) => {
  const rawMessage = String(error?.message || '').trim()
  const normalizedMessage = rawMessage.toLowerCase()

  if (
    normalizedMessage.includes('permission')
    || normalizedMessage.includes('notallowederror')
    || normalizedMessage.includes('denied')
  ) {
    return 'Akses kamera ditolak browser. Izinkan kamera untuk situs ini lalu coba lagi.'
  }

  if (
    normalizedMessage.includes('notfounderror')
    || normalizedMessage.includes('devices not found')
    || normalizedMessage.includes('camera not found')
    || normalizedMessage.includes('no cameras')
  ) {
    return 'Perangkat kamera tidak ditemukan. Coba pakai foto QR atau sambungkan kamera lebih dulu.'
  }

  if (
    normalizedMessage.includes('notreadableerror')
    || normalizedMessage.includes('trackstarterror')
    || normalizedMessage.includes('could not start video source')
  ) {
    return 'Kamera sedang dipakai aplikasi lain atau gagal dibuka. Tutup aplikasi kamera lain lalu restart scanner.'
  }

  return rawMessage || 'Kamera gagal diakses. Kamu bisa ambil foto QR lalu coba lagi.'
}

function CameraIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  )
}

function ImageIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  )
}

function RefreshCwIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 4v6h-6" />
      <path d="M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10" />
      <path d="M20.49 15a9 9 0 0 1-14.13 3.36L1 14" />
    </svg>
  )
}

function QrScannerPanel({
  isOpen,
  isSubmitting = false,
  onClose,
  onDetected,
}) {
  const scannerContainerId = useId().replace(/:/g, '-')
  const scannerRef = useRef(null)
  const onDetectedRef = useRef(onDetected)
  const isSubmittingRef = useRef(isSubmitting)
  const isHandlingScanRef = useRef(false)
  const fileInputRef = useRef(null)
  const [cameraError, setCameraError] = useState('')
  const [isStartingCamera, setIsStartingCamera] = useState(false)
  const [restartKey, setRestartKey] = useState(0)

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  useEffect(() => {
    isSubmittingRef.current = isSubmitting
  }, [isSubmitting])

  const getOrCreateScanner = useCallback(() => {
    if (scannerRef.current) {
      return scannerRef.current
    }

    scannerRef.current = new Html5Qrcode(scannerContainerId, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    })

    return scannerRef.current
  }, [scannerContainerId])

  const clearScanner = useCallback(async () => {
    const scanner = scannerRef.current
    if (!scanner) {
      return
    }

    try {
      const state = scanner.getState()

      if (state === Html5QrcodeScannerState.SCANNING || state === Html5QrcodeScannerState.PAUSED) {
        await scanner.stop()
      }
    } catch {
      // Abaikan error stop agar panel tetap bisa ditutup/reset.
    }

    try {
      scanner.clear()
    } catch {
      // Library bisa melempar kalau clear dipanggil saat elemen sudah bersih.
    }

    scannerRef.current = null
    isHandlingScanRef.current = false
  }, [])

  const handleDecodedPayload = useCallback(async (decodedText) => {
    if (isHandlingScanRef.current || isSubmittingRef.current) {
      return
    }

    isHandlingScanRef.current = true

    const payload = String(decodedText ?? '').trim()

    const isJsonLike = payload.startsWith('{') && payload.endsWith('}')
    const looksLikePresensiDaily = payload.startsWith('presensi_harian:') && payload.split(':').length === 3

    if (isJsonLike) {
      setCameraError('Terbaca QR, tetapi isinya terlihat bukan payload presensi (hasil QR bukan format teks).')
      isHandlingScanRef.current = false
      return
    }

    if (!looksLikePresensiDaily) {
      setCameraError(
        `Terbaca QR, tetapi format payload tidak sesuai. Terpotong: ${payload.slice(0, 60)}...`,
      )
      isHandlingScanRef.current = false
      return
    }

    try {
      await onDetectedRef.current?.(payload)
      await clearScanner()
    } catch (error) {
      setCameraError(
        error?.message || 'QR terbaca, tetapi presensi gagal diproses. Coba lagi.',
      )
    } finally {
      isHandlingScanRef.current = false
    }
  }, [clearScanner])

  const startScanner = useCallback(async () => {
    const scanner = getOrCreateScanner()

    try {
      await scanner.start(
        { facingMode: 'environment' },
        SCANNER_CONFIG,
        handleDecodedPayload,
        () => {},
      )
      return
    } catch {
      await clearScanner()
    }

    const cameras = await Html5Qrcode.getCameras()

    if (!Array.isArray(cameras) || cameras.length === 0) {
      throw new Error('Perangkat kamera tidak ditemukan.')
    }

    const preferredCamera =
      cameras.find((camera) => /back|rear|environment/i.test(String(camera?.label || '')))
      || cameras[0]

    const fallbackScanner = getOrCreateScanner()
    await fallbackScanner.start(
      preferredCamera.id,
      SCANNER_CONFIG,
      handleDecodedPayload,
      () => {},
    )
  }, [clearScanner, getOrCreateScanner, handleDecodedPayload])

  useEffect(() => {
    if (!isOpen) {
      clearScanner()
      return undefined
    }

    let isCancelled = false

    const startCamera = async () => {
      setIsStartingCamera(true)
      setCameraError('')

      try {
        await startScanner()
      } catch (error) {
        if (isCancelled) {
          return
        }

        setCameraError(resolveCameraErrorMessage(error))
      } finally {
        if (!isCancelled) {
          setIsStartingCamera(false)
        }
      }
    }

    startCamera()

    return () => {
      isCancelled = true
      clearScanner()
    }
  }, [clearScanner, isOpen, restartKey, startScanner])

  const handlePickQrImage = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelection = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file || isSubmitting) {
      return
    }

    setCameraError('')
    setIsStartingCamera(true)

    try {
      await clearScanner()
      const scanner = getOrCreateScanner()
      const payload = await scanner.scanFile(file, true)
      await onDetected?.(String(payload ?? '').trim())
      await clearScanner()
    } catch (error) {
      setCameraError(
        error?.message || 'QR dari gambar tidak terbaca. Coba ambil foto yang lebih jelas.',
      )
    } finally {
      setIsStartingCamera(false)
    }
  }

  if (!isOpen) {
    return null
  }

  return (
    <>
      <Modal
        show={isOpen}
        onClose={isSubmitting ? undefined : onClose}
        title="Scan QR presensi"
        subtitle="Arahkan kamera ke QR yang ditampilkan guru untuk mencatat presensi hari ini."
        size="lg"
        maxWidth="760px"
        scrollBody
        contentMaxHeight="calc(100vh - 2.5rem)"
        bodyClassName="p-0"
        footer={(
          <div className="w-100 d-flex justify-content-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4"
            >
              Tutup
            </Button>
          </div>
        )}
      >
        <div style={{ maxHeight: 'calc(100vh - 12rem)', overflowY: 'auto' }}>
          <div className="rounded-[24px] border border-[#d7e2f0] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] p-4 text-[#1b2434] shadow-[0_14px_32px_rgba(31,48,79,0.05)]">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileSelection}
            />

            <div className="rounded-[22px] border border-[#e6edf7] bg-white p-3">
              <div className="flex flex-col gap-3 border-b border-[#edf2f8] pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="inline-flex items-center gap-2 text-sm font-medium text-[#4f5f75]">
                  <CameraIcon className="h-4 w-4 shrink-0" />
                  <span>Area scan QR</span>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePickQrImage}
                    disabled={isSubmitting}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[12px] px-4 text-sm font-semibold"
                  >
                    <ImageIcon className="h-4 w-4 shrink-0" />
                    <span>Ambil foto QR</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCameraError('')
                      setRestartKey((currentValue) => currentValue + 1)
                    }}
                    disabled={isSubmitting}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[12px] px-4 text-sm font-semibold"
                  >
                    <RefreshCwIcon className="h-4 w-4 shrink-0" />
                    <span>Restart kamera</span>
                  </Button>
                </div>
              </div>

              <div className="mt-3 flex justify-center">
                <div className="w-full max-w-[420px] overflow-hidden rounded-[20px] border border-[#dde6f1] bg-[#f3f6fa]">
                  <div
                    id={scannerContainerId}
                    className="aspect-square min-h-[320px] w-full bg-[#eef3f8]"
                  />
                </div>
              </div>
            </div>

            <div className={`mt-4 rounded-[18px] border px-4 py-3 text-sm ${
              cameraError
                ? 'border-[#f1d2d7] bg-[#fff6f7] text-[#b63b4b]'
                : 'border-[#e2e9f2] bg-[#f8fafc] text-[#5f6b7b]'
            }`}>
              {isStartingCamera
                ? 'Membuka kamera atau memproses gambar QR...'
                : cameraError || 'Arahkan QR ke dalam frame. Scan akan diproses otomatis saat kode terbaca.'}
            </div>
          </div>
        </div>
      </Modal>

      <style>{`
        #${scannerContainerId},
        #${scannerContainerId} > div {
          width: 100% !important;
          height: 100% !important;
          min-height: 320px !important;
          max-width: 100% !important;
          overflow: hidden;
        }

        #${scannerContainerId} video,
        #${scannerContainerId} canvas,
        #${scannerContainerId} img {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
        }
      `}</style>
    </>
  )
}

export default QrScannerPanel
