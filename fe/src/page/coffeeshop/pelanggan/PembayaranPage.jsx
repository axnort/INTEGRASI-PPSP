import { useEffect, useState } from 'react'
import { FiArrowLeft, FiCheck, FiCheckCircle, FiCopy, FiCreditCard, FiDownload, FiLink, FiMapPin, FiShoppingBag, FiUpload, FiUser } from './components/CustomerIcons.jsx'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import TopBarPelanggan from './components/TopBarPelanggan'
import { confirmCustomerPayment, getCustomerOrderStatus } from './services/orderService'
import { clearStoredCustomerOrderSession } from './services/customerOrderSession'
import {
  getStoredCustomerCheckoutSession,
  persistCustomerCheckoutSession,
} from './services/customerCheckoutSession'
import {
  getCustomerOrderNumber,
  getJenisPenjualanLabel,
  normalizeStatusTrPenjualan,
} from './utils/customerOrderHelpers'
import { resolvePaymentRejectionNotice } from './utils/customerPaymentStatus'
import { useAlert } from '../../../hooks/useAlert.js'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`

const CUSTOMER_PAYMENT_METHOD_OPTIONS = [
  {
    value: 'Tunai',
    label: 'Tunai',
    description: 'Bayar langsung ke kasir sesuai arahan petugas.',
  },
  {
    value: 'QRIS',
    label: 'QRIS',
    description: 'Scan kode QRIS saat membayar DP atau pelunasan di kasir.',
  },
]

const GENERIC_PAYMENT_METHOD = 'Bayar di Kasir'
const QRIS_PAYMENT_PREVIEW = {
  imageSrc: '/qris.jpg',
  merchantName: "Bop's Coffee & Eatery",
  note: 'Scan QRIS ini dari e-wallet atau mobile banking sebelum menekan tombol Bayar.',
}

const resolveCustomerPaymentMethodLabel = (value) => {
  const method = String(value ?? '').trim()

  if (!method || method.toLowerCase() === 'transfer') {
    return GENERIC_PAYMENT_METHOD
  }

  return method
}

const isSelectableCustomerPaymentMethod = (value) =>
  CUSTOMER_PAYMENT_METHOD_OPTIONS.some((option) => option.value === String(value ?? '').trim())

const resolveMergedPaymentMethod = (nextValue, currentValue) => {
  if (isSelectableCustomerPaymentMethod(nextValue)) {
    return String(nextValue).trim()
  }

  if (isSelectableCustomerPaymentMethod(currentValue)) {
    return String(currentValue).trim()
  }

  return resolveCustomerPaymentMethodLabel(nextValue || currentValue)
}
const resolvePromoLabel = (promo, fallbackValue = '') =>
  promo?.title || promo?.namaPromo || fallbackValue

const resolvePaymentStatusMeta = (value, orderType = 'dine_in') => {
  const normalizedValue = String(value ?? '').trim().toLowerCase()
  const isPreOrder = orderType === 'pre_order'

  if (normalizedValue === 'belum_dibayar') {
    return {
      badge: 'Pesanan Berhasil',
      title: 'Pesanan berhasil dibuat',
      description:
        'Silakan lakukan pembayaran di kasir. Sebutkan nama pelanggan agar petugas bisa langsung melanjutkan proses pesanan Anda.',
      statusLabel: 'Menunggu Pembayaran',
      instructionText: 'Lanjutkan ke halaman pembayaran untuk memproses pesanan Anda.',
    }
  }

  if (normalizedValue === 'draft') {
    return {
      badge: 'Draft Pesanan',
      title: 'Pesanan masih disimpan',
      description:
        'Pesanan Anda belum dikirim ke kasir. Lanjutkan checkout untuk memproses pesanan ini.',
      statusLabel: 'Draft Pesanan',
      instructionText: 'Periksa detail pesanan sebelum melanjutkan checkout.',
    }
  }

  if (normalizedValue === 'rejected') {
    return {
      badge: isPreOrder ? 'Pre-Order Ditolak' : 'Pesanan Ditolak',
      title: isPreOrder ? 'Pre order ditolak petugas' : 'Pesanan ditolak',
      description:
        isPreOrder
          ? 'Pre order Anda ditolak oleh petugas atau guru koordinator. Session pembayaran ini sudah ditutup.'
          : 'Pesanan Anda ditolak oleh petugas. Session pembayaran ini sudah ditutup.',
      statusLabel: isPreOrder ? 'Pre-Order Ditolak' : 'Pesanan Ditolak',
      instructionText: 'Silakan scan QR lagi untuk membuat pesanan baru.',
    }
  }

  if (normalizedValue === 'verified') {
    return {
      badge: 'Pre-Order Diverifikasi',
      title: 'Lanjutkan pembayaran DP',
      description:
        'Pre order Anda sudah diverifikasi petugas. Silakan lakukan pembayaran DP di kasir untuk memulai proses pesanan.',
      statusLabel: 'Menunggu Pembayaran DP',
      instructionText: 'Pilih metode bayar lalu tekan Bayar untuk melanjutkan pembayaran DP.',
    }
  }

  if (normalizedValue === 'pending_dp_confirmation') {
    return {
      badge: 'Konfirmasi DP Dikirim',
      title: 'Menunggu konfirmasi pembayaran DP',
      description:
        'Pembayaran DP Anda sudah dikirim dan sedang menunggu konfirmasi petugas sebelum pre order masuk ke tahap persiapan.',
      statusLabel: 'Menunggu Konfirmasi Petugas',
      instructionText: 'Pantau status pre order Anda sambil menunggu konfirmasi petugas.',
    }
  }

  if (normalizedValue === 'paid_dp') {
    return {
      badge: 'DP Diterima',
      title: 'Pembayaran DP berhasil dikonfirmasi',
      description:
        'Pembayaran DP Anda sudah dikonfirmasi petugas. Pre order sekarang sedang disiapkan.',
      statusLabel: 'Pesanan Sedang Disiapkan',
      instructionText: 'Pantau status pre order Anda sampai masuk ke tahap pelunasan.',
    }
  }

  if (normalizedValue === 'paid') {
    return {
      badge: 'Pembayaran Diterima',
      title: isPreOrder ? 'Pembayaran berhasil dikonfirmasi' : 'Pembayaran berhasil dikonfirmasi',
      description:
        isPreOrder
          ? 'Pembayaran Anda sudah diterima kasir. Anda akan diarahkan kembali ke status pre order untuk melihat progres pesanan.'
          : 'Pembayaran Anda sudah diterima kasir. Pesanan sedang masuk ke antrian untuk diproses.',
      statusLabel: isPreOrder ? 'Pembayaran Diterima' : 'Menunggu Pesanan Diproses',
      instructionText: 'Simpan detail ini sampai pesanan Anda selesai disiapkan.',
    }
  }

  if (normalizedValue === 'processing') {
    return {
      badge: 'Sedang Diproses',
      title: 'Pesanan sedang disiapkan',
      description:
        'Tim kami sedang menyiapkan pesanan Anda. Mohon tunggu sebentar.',
      statusLabel: 'Sedang Diproses',
      instructionText: 'Simpan detail ini sampai pesanan Anda siap.',
    }
  }

  if (normalizedValue === 'awaiting_full_payment') {
    return {
      badge: 'Pelunasan Pre-Order',
      title: 'Lanjutkan pembayaran lunas',
      description:
        'Pre order Anda sudah selesai disiapkan. Silakan lakukan pembayaran lunas di kasir agar pesanan dapat diserahkan.',
      statusLabel: 'Menunggu Pembayaran Lunas',
      instructionText: 'Pilih metode bayar lalu tekan Bayar untuk melanjutkan pelunasan.',
    }
  }

  if (normalizedValue === 'pending_full_confirmation') {
    return {
      badge: 'Konfirmasi Pelunasan Dikirim',
      title: 'Menunggu konfirmasi pembayaran lunas',
      description:
        'Pembayaran lunas Anda sudah dikirim dan sedang menunggu konfirmasi petugas sebelum pre order dinyatakan siap diantar atau diambil.',
      statusLabel: 'Menunggu Konfirmasi Petugas',
      instructionText: 'Pantau status pre order Anda sambil menunggu konfirmasi petugas.',
    }
  }

  if (normalizedValue === 'full_payment_confirmed') {
    return {
      badge: 'Pelunasan Terkonfirmasi',
      title: 'Pelunasan berhasil dikonfirmasi',
      description:
        'Pembayaran lunas Anda sudah dikonfirmasi petugas. Pre order sedang menunggu ditandai siap diantar atau diambil.',
      statusLabel: 'Pelunasan Terkonfirmasi',
      instructionText: 'Pantau status pre order Anda sampai masuk ke tahap siap diantar atau diambil.',
    }
  }

  if (normalizedValue === 'ready') {
    if (isPreOrder) {
      return {
        badge: 'Pre-Order Siap',
        title: 'Pre order siap diantar atau diambil',
        description:
          'Petugas sudah menandai pre order Anda siap untuk diantar atau diambil sesuai arahan.',
        statusLabel: 'Siap Diantar / Diambil',
        instructionText:
          'Tunjukkan detail ini saat pengantaran atau pengambilan pesanan sambil menunggu konfirmasi diterima.',
      }
    }

    return {
      badge: 'Pesanan Siap',
      title: 'Pesanan siap diambil',
      description:
        'Pesanan Anda sudah siap. Silakan tunggu panggilan petugas atau ambil sesuai arahan.',
      statusLabel: 'Siap Diambil',
      instructionText: 'Tunjukkan detail ini saat mengambil pesanan.',
    }
  }

  if (normalizedValue === 'selesai') {
    return {
      badge: 'Pesanan Selesai',
      title: 'Pesanan selesai',
      description:
        'Pesanan Anda sudah selesai. Terima kasih sudah memesan di Bop\'s Coffee & Eatery.',
      statusLabel: 'Pesanan Selesai',
      instructionText: 'Detail ini disimpan sebagai ringkasan pesanan Anda.',
    }
  }

  if (normalizedValue === 'done') {
    return {
      badge: isPreOrder ? 'Pre-Order Selesai' : 'Pesanan Selesai',
      title: isPreOrder ? 'Pre order selesai' : 'Pesanan selesai',
      description:
        isPreOrder
          ? 'Pelunasan sudah diterima dan pre order Anda sudah diterima atau diambil. Terima kasih sudah memesan di Bop\'s Coffee & Eatery.'
          : 'Pesanan Anda sudah selesai. Terima kasih sudah memesan di Bop\'s Coffee & Eatery.',
      statusLabel: 'Selesai',
      instructionText: 'Detail ini disimpan sebagai ringkasan pesanan Anda.',
    }
  }

  if (normalizedValue === 'expired') {
    return {
      badge: 'Pesanan Kedaluwarsa',
      title: 'Pesanan tidak lagi aktif',
      description:
        'Pesanan ini sudah kedaluwarsa. Silakan lakukan pemesanan ulang jika masih dibutuhkan.',
      statusLabel: 'Kedaluwarsa',
      instructionText: 'Hubungi petugas jika Anda membutuhkan bantuan.',
    }
  }

  return {
    badge: 'Pesanan Berhasil',
    title: 'Pesanan berhasil dibuat',
    description:
      'Silakan lakukan pembayaran di kasir. Sebutkan nama pelanggan agar petugas bisa langsung melanjutkan proses pesanan Anda.',
    statusLabel: 'Menunggu Pembayaran',
    instructionText: 'Tunjukkan detail berikut ke kasir.',
  }
}

const hasCheckoutPayload = (value) =>
  Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (
      value.transactionId ||
      value.orderNumber ||
      value.totalPrice ||
      value.totalPrice === 0 ||
      (Array.isArray(value.items) && value.items.length)
    ),
  )

const FALLBACK_PAYMENT_STATE = {
  orderNumber: 'DINE-IN-07',
  customerName: 'Pelanggan',
  tableNumber: 7,
  orderType: 'dine_in',
  orderTypeLabel: getJenisPenjualanLabel('dine_in'),
  address: '',
  downPayment: 0,
  paymentMethod: 'Bayar di Kasir',
  paymentProofDp: '',
  paymentProofDpUrl: '',
  paymentProofLunas: '',
  paymentProofLunasUrl: '',
  paymentProofUrl: '',
  statusPenjualan: 'belum_dibayar',
  items: [],
  totalPrice: 0,
  paymentRejectionNotice: null,
}

const FINAL_PAYMENT_STATUSES = new Set(['done', 'selesai', 'rejected', 'expired'])
const DINE_IN_FINAL_STATUSES = new Set(['done', 'selesai', 'expired'])

const mergePaymentState = (currentState, nextState) => ({
  ...(currentState ?? {}),
  ...(nextState ?? {}),
  transactionId: nextState?.transactionId || currentState?.transactionId || '',
  orderNumber:
    nextState?.orderNumber ||
    nextState?.transactionId ||
    currentState?.orderNumber ||
    currentState?.transactionId ||
    '-',
  customerName: nextState?.customerName || currentState?.customerName || 'Pelanggan',
  orderType: nextState?.orderType || currentState?.orderType || 'dine_in',
  orderTypeLabel:
    nextState?.orderTypeLabel
    || currentState?.orderTypeLabel
    || getJenisPenjualanLabel('dine_in'),
  address: nextState?.address ?? currentState?.address ?? '',
  downPayment: nextState?.downPayment ?? currentState?.downPayment ?? 0,
  paymentMethod: resolveMergedPaymentMethod(
    nextState?.paymentMethod,
    currentState?.paymentMethod,
  ),
  paymentProofDp: nextState?.paymentProofDp || currentState?.paymentProofDp || '',
  paymentProofDpUrl: nextState?.paymentProofDpUrl || currentState?.paymentProofDpUrl || '',
  paymentProofLunas: nextState?.paymentProofLunas || currentState?.paymentProofLunas || '',
  paymentProofLunasUrl: nextState?.paymentProofLunasUrl || currentState?.paymentProofLunasUrl || '',
  paymentProofUrl: nextState?.paymentProofUrl || currentState?.paymentProofUrl || '',
  statusPenjualan:
    nextState?.statusPenjualan || currentState?.statusPenjualan || 'belum_dibayar',
  items:
    Array.isArray(nextState?.items) && nextState.items.length
      ? nextState.items
      : currentState?.items ?? [],
  totalQuantity: nextState?.totalQuantity ?? currentState?.totalQuantity,
  subtotal: nextState?.subtotal ?? currentState?.subtotal,
  discountAmount: nextState?.discountAmount ?? currentState?.discountAmount,
  selectedPromoLabel:
    nextState?.selectedPromoLabel
    || currentState?.selectedPromoLabel
    || resolvePromoLabel(nextState?.appliedPromo || currentState?.appliedPromo),
  appliedPromo: nextState?.appliedPromo || currentState?.appliedPromo || null,
  totalPrice: nextState?.totalPrice ?? currentState?.totalPrice ?? 0,
  sessionToken: nextState?.sessionToken || currentState?.sessionToken || '',
  paymentRejectionNotice:
    resolvePaymentRejectionNotice(currentState, nextState)
    || nextState?.paymentRejectionNotice
    || currentState?.paymentRejectionNotice
    || null,
})

const resolveInitialPaymentState = (locationState) => {
  const storedCheckoutState = getStoredCustomerCheckoutSession()

  if (hasCheckoutPayload(locationState)) {
    return mergePaymentState(storedCheckoutState, locationState)
  }

  if (hasCheckoutPayload(storedCheckoutState)) {
    return mergePaymentState(FALLBACK_PAYMENT_STATE, storedCheckoutState)
  }

  return FALLBACK_PAYMENT_STATE
}

const formatPlainCurrencyNumber = (value) =>
  String(Number(value || 0).toLocaleString('id-ID'))

function PembayaranPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const alert = useAlert()
  const [paymentState, setPaymentState] = useState(() => {
    const queryParams = new URLSearchParams(location.search)
    const urlToken = queryParams.get('token') || queryParams.get('session_token')
    const initialState = resolveInitialPaymentState(location.state)
    if (urlToken && !initialState.sessionToken) {
      return {
        ...initialState,
        sessionToken: urlToken,
        statusPenjualan: 'belum_dibayar',
      }
    }
    return initialState
  })
  const [isStatusRefreshing, setIsStatusRefreshing] = useState(false)
  const [statusRefreshError, setStatusRefreshError] = useState('')
  const [isSubmittingConfirmation, setIsSubmittingConfirmation] = useState(false)
  const [confirmationError, setConfirmationError] = useState('')
  const [copiedTransferField, setCopiedTransferField] = useState('')
  const [paymentProofUrl, setPaymentProofUrl] = useState('')

  useEffect(() => {
    if (hasCheckoutPayload(location.state)) {
      const nextState = mergePaymentState(getStoredCustomerCheckoutSession(), location.state)

      persistCustomerCheckoutSession(nextState)
      setPaymentState(nextState)
    }
  }, [location.state])

  useEffect(() => {
    if (!paymentState.sessionToken) {
      setIsStatusRefreshing(false)
      setStatusRefreshError('')
      return undefined
    }

    let isCancelled = false

    const syncLatestStatus = async ({ silent = false } = {}) => {
      if (!silent) {
        setIsStatusRefreshing(true)
      }

      try {
        const latestPaymentState = await getCustomerOrderStatus(paymentState.sessionToken)

        if (isCancelled) {
          return
        }

        setPaymentState((currentState) => {
          const resolvedState = mergePaymentState(currentState, latestPaymentState)

          persistCustomerCheckoutSession(resolvedState)
          return resolvedState
        })
        setStatusRefreshError('')
      } catch (error) {
        if (!isCancelled) {
          setStatusRefreshError(error?.message || 'Status pesanan terbaru belum bisa dimuat.')
        }
      } finally {
        if (!silent && !isCancelled) {
          setIsStatusRefreshing(false)
        }
      }
    }

    syncLatestStatus()

    if (FINAL_PAYMENT_STATUSES.has(normalizeStatusTrPenjualan(paymentState.statusPenjualan))) {
      return () => {
        isCancelled = true
      }
    }

    const pollingId = window.setInterval(() => {
      syncLatestStatus({ silent: true })
    }, 10000)

    return () => {
      isCancelled = true
      window.clearInterval(pollingId)
    }
  }, [paymentState.sessionToken, paymentState.statusPenjualan])

  useEffect(() => {
    if (normalizeStatusTrPenjualan(paymentState.statusPenjualan) !== 'rejected' || !paymentState.sessionToken) {
      return
    }

    setPaymentState((currentState) => {
      const resolvedState = {
        ...currentState,
        sessionToken: '',
      }

      persistCustomerCheckoutSession(resolvedState)
      clearStoredCustomerOrderSession()
      return resolvedState
    })
  }, [paymentState.sessionToken, paymentState.statusPenjualan])

  useEffect(() => {
    const normalizedStatus = normalizeStatusTrPenjualan(paymentState.statusPenjualan)

    if (paymentState.orderType === 'pre_order' || !paymentState.sessionToken || !DINE_IN_FINAL_STATUSES.has(normalizedStatus)) {
      return
    }

    setPaymentState((currentState) => {
      const resolvedState = {
        ...currentState,
        sessionToken: '',
      }

      persistCustomerCheckoutSession(resolvedState)
      clearStoredCustomerOrderSession()
      return resolvedState
    })
  }, [paymentState.orderType, paymentState.sessionToken, paymentState.statusPenjualan])

  const items = paymentState.items ?? []
  const subtotal =
    paymentState.subtotal ?? items.reduce((sum, item) => sum + item.qty * item.price, 0)
  const discountAmount = paymentState.discountAmount ?? 0
  const totalPrice = paymentState.totalPrice ?? Math.max(0, subtotal - discountAmount)
  const remainingPayment = Math.max(0, totalPrice - Number(paymentState.downPayment || 0))
  const totalQuantity =
    paymentState.totalQuantity ?? items.reduce((sum, item) => sum + item.qty, 0)
  const selectedPromoLabel =
    paymentState.selectedPromoLabel || resolvePromoLabel(paymentState.appliedPromo)
  const normalizedPaymentStatus = normalizeStatusTrPenjualan(paymentState.statusPenjualan)
  const paymentStatusMeta = resolvePaymentStatusMeta(
    paymentState.statusPenjualan,
    paymentState.orderType,
  )
  const paymentRejectionNotice = paymentState.paymentRejectionNotice
  const displayOrderNumber = getCustomerOrderNumber(paymentState)
  const displayCustomerName = paymentState.customerName || 'Pelanggan'
  const displayOrderTypeLabel =
    paymentState.orderTypeLabel || getJenisPenjualanLabel('dine_in')
  const isPreOrder = paymentState.orderType === 'pre_order'
  const canChoosePaymentMethod =
    isPreOrder && ['verified', 'awaiting_full_payment'].includes(normalizedPaymentStatus)
  const canConfirmPayment =
    isPreOrder && ['verified', 'awaiting_full_payment'].includes(normalizedPaymentStatus)
  const selectedPaymentMethod = isSelectableCustomerPaymentMethod(paymentState.paymentMethod)
    ? paymentState.paymentMethod
    : 'Tunai'
  const displayPaymentMethod = resolveCustomerPaymentMethodLabel(paymentState.paymentMethod)
  const isFinalPreOrderPaymentStage = ['awaiting_full_payment', 'pending_full_confirmation', 'full_payment_confirmed', 'ready', 'done'].includes(
    normalizedPaymentStatus,
  )
  const paymentActionNoun =
    isFinalPreOrderPaymentStage ? 'pelunasan' : 'pembayaran DP'
  const payableAmount = isFinalPreOrderPaymentStage
    ? remainingPayment
    : Number(paymentState.downPayment || 0)
  const paymentProofFieldName = isFinalPreOrderPaymentStage ? 'BUKTI_LUNAS' : 'BUKTI_DP'
  const resolvedPaymentProofUrl =
    paymentState.paymentProofUrl ||
    (isFinalPreOrderPaymentStage
      ? paymentState.paymentProofLunasUrl || paymentState.paymentProofLunas
      : paymentState.paymentProofDpUrl || paymentState.paymentProofDp)
  const requiresPaymentProof = selectedPaymentMethod !== 'Tunai'
  const paymentActionLabel =
    paymentRejectionNotice?.stage === 'full'
      ? 'Bayar Lunas Lagi'
      : paymentRejectionNotice?.stage === 'dp'
        ? 'Bayar DP Lagi'
        : isFinalPreOrderPaymentStage
          ? 'Bayar Lunas'
          : 'Bayar DP'
  const paymentInstructions =
    paymentRejectionNotice?.description || paymentStatusMeta.instructionText

  useEffect(() => {
    if (!canChoosePaymentMethod || isSelectableCustomerPaymentMethod(paymentState.paymentMethod)) {
      return
    }

    setPaymentState((currentState) => {
      const resolvedState = {
        ...currentState,
        paymentMethod: 'Tunai',
      }

      persistCustomerCheckoutSession(resolvedState)
      return resolvedState
    })
  }, [canChoosePaymentMethod, paymentState.paymentMethod])

  useEffect(() => {
    if (!isPreOrder) {
      return
    }

    if (!['paid_dp', 'paid', 'processing', 'full_payment_confirmed', 'ready', 'done', 'expired'].includes(normalizedPaymentStatus)) {
      return
    }

    navigate('/pelanggan/status-pesanan-po', {
      replace: true,
      state: paymentState,
    })
  }, [isPreOrder, navigate, normalizedPaymentStatus, paymentState])

  const handleSelectPaymentMethod = (nextMethod) => {
    if (!isSelectableCustomerPaymentMethod(nextMethod)) {
      return
    }

    setPaymentState((currentState) => {
      const resolvedState = {
        ...currentState,
        paymentMethod: nextMethod,
      }

      persistCustomerCheckoutSession(resolvedState)
      return resolvedState
    })
    setPaymentProofUrl('')
    setConfirmationError('')
  }

  const handleBackToStatus = () => {
    navigate('/pelanggan/status-pesanan-po', {
      state: paymentState,
    })
  }

  const handleCopyTransferValue = async (fieldKey, value) => {
    const normalizedValue = String(value ?? '').trim()

    if (!normalizedValue || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return
    }

    try {
      await navigator.clipboard.writeText(normalizedValue)
      setCopiedTransferField(fieldKey)
      window.setTimeout(() => {
        setCopiedTransferField((currentValue) => (currentValue === fieldKey ? '' : currentValue))
      }, 1800)
    } catch {
      setCopiedTransferField('')
    }
  }

  const handlePay = async () => {
    if (!canConfirmPayment || !paymentState.sessionToken || isSubmittingConfirmation) {
      return
    }

    if (requiresPaymentProof && !paymentProofUrl.trim()) {
      setConfirmationError('Bukti pembayaran (link foto) wajib diisi.')
      return
    }

    setIsSubmittingConfirmation(true)
    setConfirmationError('')

    try {
      const paymentPayload = new FormData()
      paymentPayload.append('METODE_BAYAR', selectedPaymentMethod)

      if (paymentProofUrl.trim()) {
        paymentPayload.append(paymentProofFieldName, paymentProofUrl.trim())
      }

      const nextState = await confirmCustomerPayment(
        paymentPayload,
        paymentState.sessionToken,
      )

      persistCustomerCheckoutSession(nextState)
      setPaymentState(nextState)
      navigate('/pelanggan/status-pesanan-po', {
        replace: true,
        state: nextState,
      })
    } catch (error) {
      setConfirmationError(error?.message || 'Konfirmasi pembayaran belum berhasil dikirim.')
    } finally {
      setIsSubmittingConfirmation(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#162031]">
      <div className="w-full overflow-hidden border-b border-[#eef1f5] bg-white shadow-[0_14px_34px_rgba(27,36,52,0.06)]">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <TopBarPelanggan
            title="Bop's Coffee & Eatery"
            subtitle=""
            badge="B"
            action={isPreOrder ? (
              <button
                type="button"
                onClick={handleBackToStatus}
                aria-label="Kembali ke status pesanan"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[16px] border border-[#d7e0ee] bg-white text-[#265F9C] transition hover:border-[#afc2e1] hover:bg-[#e8f1fc]"
              >
                <FiArrowLeft className="h-5 w-5" />
              </button>
            ) : null}
            className="border-b-0 px-0 md:px-0"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <div className="mt-6 grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <main className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6 lg:p-8">
            <div className="relative overflow-hidden rounded-[30px] border border-[#dbe7fb] bg-[linear-gradient(145deg,#f8fbff_0%,#eef5ff_52%,#ffffff_100%)] px-5 py-6 shadow-[0_22px_50px_rgba(47,79,132,0.12)] sm:px-6">
              <div className="absolute right-[-42px] top-[-56px] h-40 w-40 rounded-full bg-[#cfe0ff] blur-3xl opacity-80" />
              <div className="absolute bottom-[-62px] left-[-28px] h-36 w-36 rounded-full bg-[#dce9ff] blur-3xl opacity-75" />
              <div className="absolute right-6 top-5 h-24 w-24 rounded-[28px] border border-white/70 bg-white/35 rotate-12" />

              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-[580px]">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#265F9C] shadow-[0_10px_24px_rgba(47,79,132,0.1)]">
                    <FiCheckCircle className="h-4 w-4" />
                    {paymentStatusMeta.badge}
                  </span>

                  <h2 className="mt-5 text-[30px] font-bold leading-tight text-[#162031] sm:text-[38px]">
                    {paymentStatusMeta.title}
                  </h2>

                  <p className="mt-3 max-w-[560px] text-sm leading-7 text-[#526176] sm:text-base">
                    {paymentStatusMeta.description}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[280px] lg:grid-cols-1">
                  <div className="rounded-[22px] border border-white/80 bg-white/80 px-4 py-4 shadow-[0_14px_32px_rgba(47,79,132,0.08)] backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-sm text-[#728198]">
                      <FiCreditCard className="h-4 w-4 text-[#265F9C]" />
                      <span>Metode pembayaran</span>
                    </div>
                    <p className="mt-2 text-base font-semibold text-[#162031]">
                      {displayPaymentMethod}
                    </p>
                  </div>

                  <div className="rounded-[22px] border border-[#d7e6fb] bg-[#dcedff] px-4 py-4 text-[#27476f] shadow-[0_16px_36px_rgba(120,170,225,0.18)]">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5b84b8]">
                      Status
                    </p>
                    <p className="mt-2 text-base font-semibold">{paymentStatusMeta.statusLabel}</p>
                    {isStatusRefreshing ? (
                      <p className="mt-2 text-xs text-[#5b84b8]">Mengecek status terbaru...</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {isPreOrder && paymentState.sessionToken ? (
              <div className="mt-6 rounded-[30px] border border-[#edf3fc] bg-[#f4f8fe] p-5 shadow-[0_12px_28px_rgba(38,95,156,0.05)]">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#265F9C]">
                      Salin Link Pelacakan Pesanan
                    </p>
                    <p className="mt-1 text-xs text-[#5b6e85]">
                      Simpan link ini untuk melacak pesanan Anda di perangkat lain atau dari rumah.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const trackingUrl = `${window.location.origin}/pelanggan/status-pesanan-po?token=${paymentState.sessionToken}`
                      if (navigator.clipboard?.writeText) {
                        navigator.clipboard.writeText(trackingUrl)
                        alert.success('Link pelacakan berhasil disalin!')
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#265F9C] shadow-sm border border-[#d2e2f7] hover:bg-[#edf4fc] transition"
                  >
                    <FiCopy className="h-3.5 w-3.5" />
                    <span>Salin Link</span>
                  </button>
                </div>
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                  <FiUser className="h-4 w-4 text-[#265F9C]" />
                  <span>Nama pelanggan</span>
                </div>
                <p className="mt-3 text-lg font-semibold text-[#162031]">
                  {paymentState.customerName}
                </p>
              </div>

              <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                  <FiCreditCard className="h-4 w-4 text-[#265F9C]" />
                  <span>Metode pembayaran</span>
                </div>
                <p className="mt-3 text-lg font-semibold text-[#162031]">
                  {displayPaymentMethod}
                </p>
              </div>

              <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                  <FiShoppingBag className="h-4 w-4 text-[#265F9C]" />
                  <span>Jenis pesanan</span>
                </div>
                <p className="mt-3 text-lg font-semibold text-[#162031]">
                  {displayOrderTypeLabel}
                </p>
              </div>
            </div>

            {isPreOrder ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                    <FiMapPin className="h-4 w-4 text-[#265F9C]" />
                    <span>Alamat pemesan</span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-[#162031]">
                    {paymentState.address || '-'}
                  </p>
                </div>

                <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                    <FiCreditCard className="h-4 w-4 text-[#265F9C]" />
                    <span>{isFinalPreOrderPaymentStage ? 'Sisa pembayaran' : 'DP'}</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-[#162031]">
                    {formatCurrency(
                      isFinalPreOrderPaymentStage
                        ? remainingPayment
                        : paymentState.downPayment,
                    )}
                  </p>
                </div>
              </div>
            ) : null}

            {canChoosePaymentMethod ? (
              <section className="mt-6 rounded-[28px] border border-[#e6ebf2] bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f1fc] text-[#265F9C]">
                    <FiCreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[20px] font-bold text-[#162031]">Metode Pembayaran</p>
                    <p className="text-sm text-[#7f8795]">
                      Pilih metode untuk {paymentActionNoun}. Opsi Tunai dan QRIS tersedia di halaman ini.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {CUSTOMER_PAYMENT_METHOD_OPTIONS.map((option) => {
                    const isSelected = selectedPaymentMethod === option.value

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleSelectPaymentMethod(option.value)}
                        className={`rounded-[22px] border px-4 py-4 text-left transition ${
                          isSelected
                            ? 'border-[#265F9C] bg-[#e8f1fc] shadow-[0_14px_28px_rgba(38,95,156,0.12)]'
                            : 'border-[#e6ebf2] bg-[#fbfcfe] hover:border-[#cbdcf2] hover:bg-[#f2f7fc]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-base font-semibold text-[#162031]">{option.label}</p>
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                              isSelected
                                ? 'bg-[#e8f1fc] text-[#265F9C]'
                                : 'bg-[#f0f2f5] text-[#8d95a3]'
                            }`}
                          >
                            {isSelected ? 'Dipilih' : 'Pilih'}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-[#6f7787]">{option.description}</p>
                      </button>
                    )
                  })}
                </div>

                {selectedPaymentMethod === 'QRIS' ? (
                  <div className="mt-4 rounded-[24px] border border-[#d7e6fb] bg-[linear-gradient(145deg,#f7fbff_0%,#eef5ff_100%)] p-4 sm:p-5">
                    <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
                      <div className="rounded-[22px] border border-[#dbe7fb] bg-white p-3 shadow-[0_14px_28px_rgba(47,79,132,0.08)]">
                        <img
                          src={QRIS_PAYMENT_PREVIEW.imageSrc}
                          alt="QRIS pembayaran"
                          className="mx-auto w-full rounded-[18px] border border-[#eef3fb] bg-[#f8fbff]"
                        />
                        <a
                          href={QRIS_PAYMENT_PREVIEW.imageSrc}
                          download="qris-bops-coffee.jpg"
                          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-[16px] border border-[#d6e2f4] bg-white px-4 py-3 text-sm font-semibold text-[#265F9C] transition hover:border-[#b5caea] hover:bg-[#e8f1fc]"
                        >
                          <FiDownload className="h-4 w-4" />
                          Download QRIS
                        </a>
                      </div>

                      <div className="grid gap-3">
                        <div className="rounded-[20px] border border-[#dbe7fb] bg-white px-4 py-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6f88ad]">
                            QRIS Pembayaran
                          </p>
                          <p className="mt-2 text-lg font-semibold text-[#162031]">
                            {QRIS_PAYMENT_PREVIEW.merchantName}
                          </p>
                          <p className="mt-2 text-sm leading-6 text-[#5d6f87]">
                            {QRIS_PAYMENT_PREVIEW.note}
                          </p>
                        </div>

                        <div className="rounded-[20px] border border-[#cfe0fb] bg-[#eaf2ff] px-4 py-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5b84b8]">
                            Nominal {paymentActionNoun}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-3">
                            <p className="text-[22px] font-semibold leading-none text-[#27476f]">
                              {formatCurrency(payableAmount)}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyTransferValue('qris-amount', formatPlainCurrencyNumber(payableAmount))
                              }
                              className="inline-flex items-center gap-2 rounded-full border border-[#b8d0f3] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#265F9C] transition hover:border-[#97bae8] hover:bg-white"
                            >
                              {copiedTransferField === 'qris-amount' ? (
                                <FiCheck className="h-3.5 w-3.5" />
                              ) : (
                                <FiCopy className="h-3.5 w-3.5" />
                              )}
                              {copiedTransferField === 'qris-amount' ? 'Tersalin' : 'Salin'}
                            </button>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-[#4f6c8f]">
                            Setelah selesai scan dan bayar, tekan tombol Bayar untuk mengirim konfirmasi ke sistem.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {requiresPaymentProof ? (
                  <div className="mt-4 rounded-[24px] border border-[#dbe7fb] bg-[#f8fbff] p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e8f1fc] text-[#265F9C]">
                        <FiLink className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-base font-semibold text-[#162031]">
                          Link Bukti {paymentActionNoun}
                        </p>
                        <p className="text-sm text-[#6f7787]">
                          Silakan masukkan link bukti pembayaran.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      <div className="relative flex items-center">
                        <input
                          type="url"
                          placeholder="https://example.com/bukti-pembayaran.jpg"
                          value={paymentProofUrl}
                          onChange={(event) => {
                            setPaymentProofUrl(event.target.value)
                            setConfirmationError('')
                          }}
                          className="w-full rounded-[16px] border border-[#b7cceb] bg-white px-4 py-3.5 pr-20 text-sm text-[#162031] outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#e8f1fc]"
                        />
                        <span className="absolute right-3 rounded-full bg-[#e8f1fc] px-3 py-1 text-xs font-semibold text-[#265F9C]">
                          {paymentProofFieldName === 'BUKTI_LUNAS' ? 'LUNAS' : 'DP'}
                        </span>
                      </div>
                      <p className="text-xs text-[#7f8795] px-1">
                        Contoh: https://i.ibb.co.id/image.png
                      </p>
                    </div>

                    {(paymentProofUrl.trim().startsWith('http://') || paymentProofUrl.trim().startsWith('https://')) ? (
                      <div className="mt-4 overflow-hidden rounded-[20px] border border-[#dbe7fb] bg-white">
                        <p className="bg-[#f0f5fc] px-4 py-2 text-xs font-semibold text-[#265F9C] border-b border-[#dbe7fb]">
                          Pratinjau Foto
                        </p>
                        <img
                          src={paymentProofUrl.trim()}
                          alt="Pratinjau bukti pembayaran"
                          className="max-h-[350px] w-full object-contain bg-[#fbfcfe] p-2"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            const errorEl = document.getElementById('preview-error-msg');
                            if (errorEl) errorEl.style.display = 'block';
                          }}
                          onLoad={(e) => {
                            e.target.style.display = 'block';
                            const errorEl = document.getElementById('preview-error-msg');
                            if (errorEl) errorEl.style.display = 'none';
                          }}
                        />
                        <div id="preview-error-msg" className="hidden p-4 text-center text-xs text-[#c24343]">
                          Gambar tidak dapat dimuat. Pastikan URL mengarah ke file foto yang valid.
                        </div>
                      </div>
                    ) : resolvedPaymentProofUrl ? (
                      <div className="mt-4 overflow-hidden rounded-[20px] border border-[#dbe7fb] bg-white">
                        <p className="bg-[#f0f5fc] px-4 py-2 text-xs font-semibold text-[#265F9C] border-b border-[#dbe7fb]">
                          Bukti Pembayaran Tersimpan
                        </p>
                        <img
                          src={resolvedPaymentProofUrl}
                          alt="Bukti pembayaran"
                          className="max-h-[350px] w-full object-contain bg-[#fbfcfe] p-2"
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            ) : null}

            <div className="mt-6 rounded-[28px] border border-[#e6ebf2] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f1fc] text-[#265F9C]">
                  <FiCheckCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-[#162031]">Instruksi</p>
                  <p className="text-sm text-[#7f8795]">{paymentInstructions}</p>
                </div>
              </div>

              {paymentRejectionNotice ? (
                <div className="mt-5 rounded-[20px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-4">
                  <p className="text-sm font-semibold text-[#c24343]">
                    {paymentRejectionNotice.title}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[#c24343]">
                    {paymentRejectionNotice.description}
                  </p>
                </div>
              ) : null}

              {statusRefreshError ? (
                <div className="mt-5 rounded-[18px] border border-[#f3d9bf] bg-[#fff8ee] px-4 py-3 text-sm text-[#9a622a]">
                  {statusRefreshError}
                </div>
              ) : null}

              {confirmationError ? (
                <div className="mt-5 rounded-[18px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3 text-sm text-[#c24343]">
                  {confirmationError}
                </div>
              ) : null}

              <div className="mt-5 space-y-3 text-sm text-[#556070]">
                <div className="flex items-center justify-between rounded-[18px] bg-[#f7f9fc] px-4 py-3">
                  <span>Nomor pesanan</span>
                  <span className="font-semibold text-[#162031]">{displayOrderNumber}</span>
                </div>
                <div className="flex items-center justify-between rounded-[18px] bg-[#f7f9fc] px-4 py-3">
                  <span>Nama pelanggan</span>
                  <span className="font-semibold text-[#162031]">{displayCustomerName}</span>
                </div>
                <div className="flex items-center justify-between rounded-[18px] bg-[#f7f9fc] px-4 py-3">
                  <span>Total item</span>
                  <span className="font-semibold text-[#162031]">{totalQuantity}</span>
                </div>
              </div>

              {isPreOrder ? (
                <div className="mt-5">
                  {canConfirmPayment ? (
                    <Button
                      className="min-h-12 w-full justify-center"
                      onClick={handlePay}
                      disabled={isSubmittingConfirmation}
                    >
                      {isSubmittingConfirmation ? 'Mengirim...' : paymentActionLabel}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </main>

          <aside className="space-y-6">
            <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f1fc] text-[#265F9C]">
                  <FiShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-[#162031]">Ringkasan</p>
                  <p className="text-sm text-[#7f8795]">Pesanan yang akan dibayar di kasir</p>
                </div>
              </div>

              <div className={`mt-5 space-y-2.5 ${items.length > 4 ? 'max-h-[300px] overflow-y-auto pr-1.5 sm:max-h-[380px]' : ''}`}>
                {items.length ? (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 rounded-[16px] border border-[#e8edf5] bg-white p-3 shadow-[0_8px_20px_rgba(27,36,52,0.04)] sm:rounded-[20px] sm:p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#162031] sm:text-base">{item.title}</p>
                        <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.12em] text-[#8891a0] sm:text-xs">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="shrink-0 text-right flex flex-col items-end gap-1">
                        <p className="text-xs font-semibold text-[#6f7787] sm:text-sm">{item.qty}x</p>
                        <p className="text-xs font-bold text-[#162031] sm:text-sm">
                          {formatCurrency(item.qty * item.price)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[24px] border border-dashed border-[#d7deeb] bg-[#fbfcfe] px-4 py-10 text-center">
                    <p className="text-sm font-medium text-[#5f6b7b]">Belum ada item pesanan</p>
                  </div>
                )}
              </div>

              <div className="mt-5 rounded-[22px] border border-[#e6edf6] bg-[#fbfcfe] px-4 py-4">
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Diskon</span>
                    <span>{discountAmount ? `- ${formatCurrency(discountAmount)}` : '-'}</span>
                  </div>
                  {discountAmount > 0 ? (
                    <div className="rounded-[16px] bg-white px-3 py-3 text-xs font-medium text-[#265F9C]">
                      Promo aktif: {selectedPromoLabel || 'Promo pelanggan'}
                    </div>
                  ) : null}
                  {isPreOrder ? (
                    <div className="flex items-center justify-between text-[#6f7b8c]">
                      <span>{isFinalPreOrderPaymentStage ? 'Sisa bayar' : 'DP'}</span>
                      <span>
                        {formatCurrency(
                          isFinalPreOrderPaymentStage ? remainingPayment : paymentState.downPayment,
                        )}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between border-t border-[#e6edf6] pt-3 text-base font-semibold text-[#162031]">
                    <span>Total Pesanan</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default PembayaranPage
