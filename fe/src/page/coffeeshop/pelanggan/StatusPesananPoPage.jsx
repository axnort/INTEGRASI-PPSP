import { useEffect, useMemo, useState } from 'react'
import {
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiMapPin,
  FiShoppingBag,
  FiTruck,
  FiUser,
  FiCopy,
} from './components/CustomerIcons.jsx'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import OrderReceiptPreviewModal from './components/OrderReceiptPreviewModal'
import TopBarPelanggan from './components/TopBarPelanggan'
import { useAlert } from '../../../hooks/useAlert.js'
import { confirmCustomerDone, getCustomerOrderStatus } from './services/orderService'
import { clearStoredCustomerOrderSession } from './services/customerOrderSession'
import {
  getStoredCustomerCheckoutSession,
  persistCustomerCheckoutSession,
} from './services/customerCheckoutSession'
import {
  getCustomerOrderNumber,
  getJenisPenjualanLabel,
  isJenisPenjualanPreOrder,
  normalizeStatusTrPenjualan,
} from './utils/customerOrderHelpers'
import { resolvePaymentRejectionNotice } from './utils/customerPaymentStatus'
import {
  openReceiptPrintWindow,
  printOrderReceipt,
} from './utils/cashierReceiptPrinter'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`

const isPreOrderState = (value) =>
  isJenisPenjualanPreOrder(value)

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

const FALLBACK_PO_STATE = {
  orderNumber: 'PO-001',
  customerName: 'Pelanggan',
  orderType: 'pre_order',
  orderTypeLabel: getJenisPenjualanLabel('pre_order'),
  address: '',
  downPayment: 0,
  paymentMethod: 'Bayar di Kasir',
  submittedAt: '',
  statusPenjualan: 'pending',
  items: [],
  totalPrice: 0,
  totalQuantity: 0,
  paymentRejectionNotice: null,
}

const resolvePoPaymentMethodLabel = (value) => {
  const method = String(value ?? '').trim()

  if (!method || method.toLowerCase() === 'transfer') {
    return 'Bayar di Kasir'
  }

  return method
}

const FINAL_PO_STATUSES = new Set(['done', 'selesai', 'rejected', 'expired'])

const mergePoState = (currentState, nextState) => ({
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
  orderType: 'pre_order',
  orderTypeLabel:
    nextState?.orderTypeLabel
    || currentState?.orderTypeLabel
    || getJenisPenjualanLabel('pre_order'),
  address: nextState?.address ?? currentState?.address ?? '',
  downPayment: nextState?.downPayment ?? currentState?.downPayment ?? 0,
  paymentMethod: resolvePoPaymentMethodLabel(nextState?.paymentMethod || currentState?.paymentMethod),
  submittedAt: nextState?.submittedAt || currentState?.submittedAt || '',
  statusPenjualan: nextState?.statusPenjualan || currentState?.statusPenjualan || 'pending',
  items:
    Array.isArray(nextState?.items) && nextState.items.length
      ? nextState.items
      : currentState?.items ?? [],
  totalQuantity: nextState?.totalQuantity ?? currentState?.totalQuantity ?? 0,
  subtotal: nextState?.subtotal ?? currentState?.subtotal,
  discountAmount: nextState?.discountAmount ?? currentState?.discountAmount ?? 0,
  totalPrice: nextState?.totalPrice ?? currentState?.totalPrice ?? 0,
  sessionToken: nextState?.sessionToken || currentState?.sessionToken || '',
  paymentRejectionNotice:
    resolvePaymentRejectionNotice(currentState, nextState)
    || nextState?.paymentRejectionNotice
    || currentState?.paymentRejectionNotice
    || null,
})

const resolveInitialPoState = (locationState) => {
  const storedCheckoutState = getStoredCustomerCheckoutSession()
  const storedPoState =
    isPreOrderState(storedCheckoutState) && hasCheckoutPayload(storedCheckoutState)
      ? storedCheckoutState
      : null

  if (isPreOrderState(locationState) && hasCheckoutPayload(locationState)) {
    return mergePoState(storedPoState || FALLBACK_PO_STATE, locationState)
  }

  if (storedPoState) {
    return mergePoState(FALLBACK_PO_STATE, storedPoState)
  }

  return FALLBACK_PO_STATE
}

const resolvePoStatusMeta = (value) => {
  const normalizedValue = String(value ?? '').trim().toLowerCase()

  if (normalizedValue === 'draft') {
    return {
      badge: 'Draft Pre-Order',
      title: 'Pre order masih disimpan',
      description:
        'Pre order Anda belum dikirim ke kasir. Kembali ke halaman pesanan jika masih ingin mengubah data.',
      statusLabel: 'Draft',
      instructionText: 'Periksa kembali detail pre order Anda sebelum melanjutkan.',
      completedStepIndex: null,
      activeStepIndex: 0,
    }
  }

  if (normalizedValue === 'pending') {
    return {
      badge: 'Pre-Order Dibuat',
      title: 'Pre order menunggu verifikasi',
      description:
        'Pre order Anda sudah masuk ke sistem dan sedang menunggu verifikasi petugas.',
      statusLabel: 'Menunggu Verifikasi',
      instructionText: 'Tunggu petugas memverifikasi pre order Anda sebelum pembayaran DP.',
      completedStepIndex: 0,
      activeStepIndex: 1,
    }
  }

  if (normalizedValue === 'rejected') {
    return {
      badge: 'Pre-Order Ditolak',
      title: 'Pre order ditolak petugas',
      description:
        'Pre order Anda ditolak oleh petugas atau guru koordinator. Session pesanan ini sudah ditutup.',
      statusLabel: 'Pre-Order Ditolak',
      instructionText: 'Silakan scan QR lagi untuk membuat pre order baru.',
      completedStepIndex: 0,
      activeStepIndex: null,
    }
  }

  if (normalizedValue === 'verified') {
    return {
      badge: 'Pre-Order Diverifikasi',
      title: 'Pre order sudah diverifikasi',
      description:
        'Pre order Anda sudah dicek petugas. Lanjutkan pembayaran DP agar pesanan bisa masuk ke tahap persiapan.',
      statusLabel: 'Menunggu Pembayaran DP',
      instructionText: 'Lanjutkan ke halaman pembayaran untuk melakukan pembayaran DP.',
      completedStepIndex: 1,
      activeStepIndex: 2,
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
      completedStepIndex: 2,
      activeStepIndex: 3,
    }
  }

  if (normalizedValue === 'paid_dp') {
    return {
      badge: 'DP Diterima',
      title: 'Pembayaran DP berhasil dikonfirmasi',
      description:
        'Pembayaran DP Anda sudah dikonfirmasi petugas. Tim kami sedang menyiapkan pre order Anda.',
      statusLabel: 'Sedang Disiapkan',
      instructionText: 'Pantau status sampai pre order Anda masuk ke tahap pelunasan.',
      completedStepIndex: 3,
      activeStepIndex: 4,
    }
  }

  if (normalizedValue === 'paid') {
    return {
      badge: 'Pembayaran Diterima',
      title: 'Pembayaran berhasil dikonfirmasi',
      description:
        'Pembayaran untuk pesanan ini sudah diterima petugas. Tim kami akan melanjutkan proses pre order.',
      statusLabel: 'Pembayaran Diterima',
      instructionText: 'Simpan detail ini sampai pre order selesai diproses.',
      completedStepIndex: 2,
      activeStepIndex: null,
    }
  }

  if (normalizedValue === 'processing') {
    return {
      badge: 'Sedang Diproses',
      title: 'Pre order sedang disiapkan',
      description:
        'Kitchen dan barista sedang menyiapkan pre order Anda. Pantau halaman ini untuk update terbaru.',
      statusLabel: 'Sedang Diproses',
      instructionText: 'Pantau status sampai pre order Anda siap diambil.',
      completedStepIndex: 3,
      activeStepIndex: 4,
    }
  }

  if (normalizedValue === 'awaiting_full_payment') {
    return {
      badge: 'Pelunasan Pre-Order',
      title: 'Pre order siap, lanjutkan pembayaran lunas',
      description:
        'Pre order Anda sudah selesai disiapkan. Silakan lakukan pembayaran lunas di kasir sebelum pesanan diambil.',
      statusLabel: 'Menunggu Pembayaran Lunas',
      instructionText: 'Buka halaman pembayaran untuk memilih metode bayar lalu tekan Bayar setelah Anda melunasi pesanan di kasir.',
      completedStepIndex: 4,
      activeStepIndex: 5,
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
      completedStepIndex: 5,
      activeStepIndex: 6,
    }
  }

  if (normalizedValue === 'full_payment_confirmed') {
    return {
      badge: 'Pelunasan Terkonfirmasi',
      title: 'Pelunasan berhasil dikonfirmasi',
      description:
        'Pembayaran lunas Anda sudah dikonfirmasi petugas. Pre order belum diserahkan dan masih menunggu ditandai siap diantar atau diambil.',
      statusLabel: 'Pelunasan Terkonfirmasi',
      instructionText: 'Pantau status sampai pre order Anda dinyatakan siap diantar atau diambil.',
      completedStepIndex: 6,
      activeStepIndex: 7,
    }
  }

  if (normalizedValue === 'ready') {
    return {
      badge: 'Pre-Order Siap',
      title: 'Pre order siap diantar atau diambil',
      description:
        'Petugas sudah menandai pre order Anda siap diantar atau diambil sesuai arahan.',
      statusLabel: 'Siap Diantar / Diambil',
      instructionText:
        'Tunjukkan nomor pesanan ini saat pengantaran atau pengambilan pre order Anda sambil menunggu konfirmasi diterima.',
      completedStepIndex: 7,
      activeStepIndex: 8,
    }
  }

  if (normalizedValue === 'done' || normalizedValue === 'selesai') {
    return {
      badge: 'Pre-Order Selesai',
      title: 'Pre order selesai',
      description:
        'Pre order Anda sudah diterima atau sudah diambil dan transaksi telah selesai. Terima kasih sudah memesan di Bop\'s Coffee & Eatery.',
      statusLabel: 'Selesai',
      instructionText: 'Detail ini tersimpan sebagai ringkasan pre order Anda.',
      completedStepIndex: 10,
      activeStepIndex: null,
    }
  }

  if (normalizedValue === 'expired') {
    return {
      badge: 'Pre-Order Kedaluwarsa',
      title: 'Pre order tidak lagi aktif',
      description:
        'Pre order ini sudah kedaluwarsa. Silakan hubungi petugas jika Anda masih membutuhkan bantuan.',
      statusLabel: 'Kedaluwarsa',
      instructionText: 'Hubungi petugas untuk penanganan lebih lanjut.',
      completedStepIndex: 0,
      activeStepIndex: null,
    }
  }

  return {
    badge: 'Pre-Order Dibuat',
    title: 'Pre order berhasil dibuat',
    description:
      'Pre order Anda sudah masuk ke sistem. Lanjutkan ke halaman pembayaran untuk verifikasi dan pembayaran DP.',
    statusLabel: 'Menunggu Konfirmasi',
    instructionText: 'Lanjutkan ke halaman pembayaran untuk melanjutkan pembayaran DP.',
    completedStepIndex: 0,
    activeStepIndex: 1,
  }
}

const buildProgressSteps = ({ completedStepIndex = null, activeStepIndex = null } = {}) =>
  [
    {
      title: 'Checkout Pre-Order',
      description: 'Data pre order berhasil dikirim dari pelanggan.',
      icon: FiCheckCircle,
    },
    {
      title: 'Pesanan Diverifikasi',
      description: 'Petugas memeriksa kelayakan pre order Anda.',
      icon: FiCreditCard,
    },
    {
      title: 'Pembayaran DP',
      description: 'Pelanggan melakukan pembayaran DP untuk memulai proses pesanan.',
      icon: FiCreditCard,
    },
    {
      title: 'Menunggu Konfirmasi DP',
      description: 'Pembayaran DP menunggu konfirmasi dari petugas.',
      icon: FiCreditCard,
    },
    {
      title: 'Sedang Disiapkan',
      description: 'Tim kami menyiapkan pesanan Anda.',
      icon: FiShoppingBag,
    },
    {
      title: 'Pembayaran Lunas',
      description: 'Pelunasan dilakukan saat pre order sudah siap diambil.',
      icon: FiCreditCard,
    },
    {
      title: 'Menunggu Konfirmasi Lunas',
      description: 'Pembayaran lunas menunggu konfirmasi dari petugas.',
      icon: FiCreditCard,
    },
    {
      title: 'Pelunasan Terkonfirmasi',
      description: 'Pembayaran lunas sudah valid dan menunggu penyerahan pesanan.',
      icon: FiCheckCircle,
    },
    {
      title: 'Siap Diantar / Diambil',
      description: 'Petugas menandai pre order siap diserahkan.',
      icon: FiClock,
    },
    {
      title: 'Diterima / Sudah Diambil',
      description: 'Pelanggan mengonfirmasi pre order sudah diterima atau diambil.',
      icon: FiTruck,
    },
    {
      title: 'Selesai',
      description: 'Transaksi pre order sudah ditutup sebagai pesanan selesai.',
      icon: FiTruck,
    },
  ].map((step, index) => ({
    ...step,
    state:
      activeStepIndex !== null && index === activeStepIndex
        ? 'active'
        : completedStepIndex !== null && index <= completedStepIndex
          ? 'completed'
          : 'upcoming',
  }))

function StatusPesananPoPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const alert = useAlert()
  const [poState, setPoState] = useState(() => {
    const queryParams = new URLSearchParams(location.search)
    const urlToken = queryParams.get('token') || queryParams.get('session_token')
    const initialState = resolveInitialPoState(location.state)
    if (urlToken && !initialState.sessionToken) {
      return {
        ...initialState,
        sessionToken: urlToken,
        statusPenjualan: 'pending',
      }
    }
    return initialState
  })
  const [isStatusRefreshing, setIsStatusRefreshing] = useState(false)
  const [statusRefreshError, setStatusRefreshError] = useState('')
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false)
  const [isPrintingReceipt, setIsPrintingReceipt] = useState(false)
  const [receiptError, setReceiptError] = useState('')
  const [isConfirmingReceived, setIsConfirmingReceived] = useState(false)
  const [confirmError, setConfirmError] = useState('')

  useEffect(() => {
    if (!(isPreOrderState(location.state) && hasCheckoutPayload(location.state))) {
      return
    }

    const nextState = mergePoState(resolveInitialPoState(null), location.state)
    persistCustomerCheckoutSession(nextState)
    setPoState(nextState)
  }, [location.state])

  useEffect(() => {
    if (!poState.sessionToken) {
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
        const latestPoState = await getCustomerOrderStatus(poState.sessionToken)

        if (isCancelled) {
          return
        }

        setPoState((currentState) => {
          const resolvedState = mergePoState(currentState, latestPoState)
          persistCustomerCheckoutSession(resolvedState)
          return resolvedState
        })
        setStatusRefreshError('')
      } catch (error) {
        if (!isCancelled) {
          setStatusRefreshError(error?.message || 'Status pre order terbaru belum bisa dimuat.')
        }
      } finally {
        if (!silent && !isCancelled) {
          setIsStatusRefreshing(false)
        }
      }
    }

    syncLatestStatus()

    if (FINAL_PO_STATUSES.has(normalizeStatusTrPenjualan(poState.statusPenjualan))) {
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
  }, [poState.sessionToken, poState.statusPenjualan])

  useEffect(() => {
    if (normalizeStatusTrPenjualan(poState.statusPenjualan) !== 'rejected' || !poState.sessionToken) {
      return
    }

    setPoState((currentState) => {
      const resolvedState = {
        ...currentState,
        sessionToken: '',
      }

      persistCustomerCheckoutSession(resolvedState)
      clearStoredCustomerOrderSession()
      return resolvedState
    })
  }, [poState.sessionToken, poState.statusPenjualan])

  const items = useMemo(() => poState.items ?? [], [poState.items])
  const subtotal = poState.subtotal ?? items.reduce((sum, item) => sum + item.qty * item.price, 0)
  const discountAmount = poState.discountAmount ?? 0
  const totalPrice = poState.totalPrice ?? Math.max(0, subtotal - discountAmount)
  const downPayment = poState.downPayment ?? 0
  const remainingPayment = Math.max(0, totalPrice - downPayment)
  const totalQuantity = poState.totalQuantity ?? items.reduce((sum, item) => sum + item.qty, 0)
  const displayOrderNumber = getCustomerOrderNumber(poState)
  const normalizedPoStatus = normalizeStatusTrPenjualan(poState.statusPenjualan)
  const canPayDownPayment = normalizedPoStatus === 'verified'
  const canPayFullPayment = normalizedPoStatus === 'awaiting_full_payment'
  const canConfirmReceived = normalizedPoStatus === 'ready'
  const canAccessReceipt = ['pending_full_confirmation', 'full_payment_confirmed', 'ready', 'done', 'selesai'].includes(
    normalizedPoStatus,
  )
  const statusMeta = resolvePoStatusMeta(poState.statusPenjualan)
  const paymentRejectionNotice = poState.paymentRejectionNotice
  const nextActionLabel =
    paymentRejectionNotice?.stage === 'full'
      ? 'Bayar Lunas Lagi'
      : paymentRejectionNotice?.stage === 'dp'
        ? 'Bayar DP Lagi'
        : canPayFullPayment
          ? 'Bayar Lunas'
          : 'Bayar DP'
  const nextActionDescription =
    paymentRejectionNotice?.description || statusMeta.instructionText
  const progressSteps = useMemo(
    () =>
      buildProgressSteps({
        completedStepIndex: statusMeta.completedStepIndex,
        activeStepIndex: statusMeta.activeStepIndex,
      }),
    [statusMeta.activeStepIndex, statusMeta.completedStepIndex],
  )
  const receiptOrder = useMemo(
    () => ({
      orderNumber: displayOrderNumber,
      customerName: poState.customerName || 'Pelanggan',
      type: 'pre_order',
      typeLabel: poState.orderTypeLabel || getJenisPenjualanLabel('pre_order'),
      statusLabel: statusMeta.statusLabel,
      paymentMethod: resolvePoPaymentMethodLabel(poState.paymentMethod),
      submittedAt: poState.submittedAt || '',
      notes: poState.address || '',
      discountAmount,
      downPayment,
      totalPrice,
      items: items.map((item, index) => ({
        id: item.id || `receipt-item-${index + 1}`,
        name: item.title || item.name || `Item ${index + 1}`,
        qty: Number(item.qty || 0),
        unitPrice: Number(item.price || 0),
        lineTotal: Number(item.lineTotal ?? Number(item.qty || 0) * Number(item.price || 0)),
      })),
    }),
    [
      discountAmount,
      displayOrderNumber,
      downPayment,
      items,
      poState.address,
      poState.customerName,
      poState.orderTypeLabel,
      poState.paymentMethod,
      poState.submittedAt,
      statusMeta.statusLabel,
      totalPrice,
    ],
  )
  const handlePaymentAction = () => {
    navigate('/pelanggan/pembayaran', {
      state: poState,
    })
  }
  const handleConfirmReceived = async () => {
    const isConfirmed = await alert.confirm({
      title: 'Konfirmasi Diterima / Diambil',
      message: 'Apakah Anda yakin pesanan pre-order ini sudah diterima atau diambil?',
      confirmText: 'Yakin',
      confirmClassName: 'btn-primary',
    })

    if (!isConfirmed) {
      return
    }

    setIsConfirmingReceived(true)
    setConfirmError('')

    try {
      const updatedState = await confirmCustomerDone(poState.sessionToken)
      setPoState((currentState) => {
        const resolvedState = mergePoState(currentState, updatedState)
        persistCustomerCheckoutSession(resolvedState)
        return resolvedState
      })
      alert.success('Pesanan berhasil dikonfirmasi selesai!')
    } catch (error) {
      setConfirmError(error?.message || 'Gagal mengonfirmasi pesanan.')
    } finally {
      setIsConfirmingReceived(false)
    }
  }
  const handleOpenReceipt = () => {
    setReceiptError('')
    setIsReceiptModalOpen(true)
  }

  const handleCloseReceipt = () => {
    setReceiptError('')
    setIsReceiptModalOpen(false)
  }

  const handlePrintReceipt = () => {
    if (!canAccessReceipt || isPrintingReceipt) {
      return
    }

    setReceiptError('')
    setIsPrintingReceipt(true)

    try {
      const printWindow = openReceiptPrintWindow(displayOrderNumber)

      if (!printWindow) {
        throw new Error('Popup cetak diblokir browser. Izinkan pop-up untuk mencetak nota.')
      }

      printOrderReceipt(printWindow, receiptOrder)
    } catch (error) {
      setReceiptError(error?.message || 'Nota belum bisa dicetak saat ini.')
    } finally {
      setIsPrintingReceipt(false)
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
            className="border-b-0 px-0 md:px-0"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 pb-16 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <div className="mt-6 grid flex-1 gap-6 xl:grid-cols-[minmax(0,1.08fr)_360px]">
          <main className="min-w-0 space-y-6">
            <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6 lg:p-8">
              <div className="relative overflow-hidden rounded-[30px] border border-[#dbe7fb] bg-[linear-gradient(145deg,#f8fbff_0%,#eef5ff_52%,#ffffff_100%)] px-5 py-6 shadow-[0_22px_50px_rgba(47,79,132,0.12)] sm:px-6">
                <div className="absolute right-[-42px] top-[-56px] h-40 w-40 rounded-full bg-[#cfe0ff] blur-3xl opacity-80" />
                <div className="absolute bottom-[-62px] left-[-28px] h-36 w-36 rounded-full bg-[#dce9ff] blur-3xl opacity-75" />
                <div className="absolute right-6 top-5 h-24 w-24 rounded-[28px] border border-white/70 bg-white/35 rotate-12" />

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-[600px]">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#265F9C] shadow-[0_10px_24px_rgba(47,79,132,0.1)]">
                      <FiCheckCircle className="h-4 w-4" />
                      {statusMeta.badge}
                    </span>

                    <h2 className="mt-5 text-[30px] font-bold leading-tight text-[#162031] sm:text-[38px]">
                      {statusMeta.title}
                    </h2>

                    <p className="mt-3 max-w-[560px] text-sm leading-7 text-[#526176] sm:text-base">
                      {statusMeta.description}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[300px] lg:grid-cols-1">
                    <div className="rounded-[22px] border border-white/80 bg-white/80 px-4 py-4 shadow-[0_14px_32px_rgba(47,79,132,0.08)] backdrop-blur-sm">
                      <div className="flex items-center gap-2 text-sm text-[#728198]">
                        <FiClock className="h-4 w-4 text-[#265F9C]" />
                        <span>Status</span>
                      </div>
                      <p className="mt-2 text-base font-semibold text-[#162031]">
                        {statusMeta.statusLabel}
                      </p>
                    </div>

                    <div className="rounded-[22px] border border-[#d7e6fb] bg-[#dcedff] px-4 py-4 text-[#27476f] shadow-[0_16px_36px_rgba(120,170,225,0.18)]">
                      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5b84b8]">
                        Nomor Pesanan
                      </p>
                      <p className="mt-2 text-base font-semibold">{displayOrderNumber}</p>
                      {isStatusRefreshing ? (
                        <p className="mt-2 text-xs text-[#5b84b8]">Mengecek status terbaru...</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                    <FiUser className="h-4 w-4 text-[#265F9C]" />
                    <span>Nama pelanggan</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-[#162031]">
                    {poState.customerName || 'Pelanggan'}
                  </p>
                </div>

                <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                    <FiCreditCard className="h-4 w-4 text-[#265F9C]" />
                    <span>Metode pembayaran</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-[#162031]">
                    {resolvePoPaymentMethodLabel(poState.paymentMethod)}
                  </p>
                </div>

                <div className="rounded-[24px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6f7787]">
                    <FiClock className="h-4 w-4 text-[#265F9C]" />
                    <span>Dibuat pada</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-[#162031]">
                    {poState.submittedAt || '-'}
                  </p>
                </div>
              </div>
            </section>

            {poState.sessionToken ? (
              <section className="rounded-[30px] border border-[#edf3fc] bg-[#f4f8fe] p-5 shadow-[0_12px_28px_rgba(38,95,156,0.05)] sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#265F9C]">
                      Salin Link Pelacakan Pesanan
                    </p>
                    <p className="mt-1 text-xs text-[#5b6e85]">
                      Simpan link ini untuk melacak pre-order Anda di perangkat lain atau dari rumah.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const trackingUrl = `${window.location.origin}/pelanggan/status-pesanan-po?token=${poState.sessionToken}`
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
              </section>
            ) : null}

            <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6 lg:p-8">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[24px] font-bold text-[#162031]">Progress Pre-Order</p>
                  <p className="mt-1 text-sm text-[#7f8795]">
                    Tracking status pesanan pre order Anda secara berkala.
                  </p>
                </div>
                <span className="inline-flex rounded-full bg-[#e8f1fc] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#265F9C]">
                  {poState.orderTypeLabel || getJenisPenjualanLabel('pre_order')}
                </span>
              </div>

              {statusRefreshError ? (
                <div className="mt-5 rounded-[20px] border border-[#f3d9bf] bg-[#fff8ee] px-4 py-4 text-sm text-[#9a622a]">
                  {statusRefreshError}
                </div>
              ) : null}

              <div className="mt-5 space-y-4">
                {progressSteps.map((step, index) => {
                  const Icon = step.icon
                  const isCompleted = step.state === 'completed'
                  const isActive = step.state === 'active'

                  return (
                    <div key={step.title} className="grid grid-cols-[44px_minmax(0,1fr)] gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`grid h-11 w-11 place-items-center rounded-full border transition-all ${isCompleted
                              ? 'border-[#c2e7cf] bg-[#f0f9f4] text-[#2f7a48]'
                              : isActive
                                ? 'border-[#9ebde8] bg-[#e8f1fc] text-[#265F9C] ring-4 ring-[#e8f1fc]/60'
                                : 'border-[#e2e8f0] bg-[#f8fafc] text-[#94a3b8]'
                            }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        {index < progressSteps.length - 1 ? (
                          <div
                            className={`mt-2 h-12 w-0.5 ${isCompleted ? 'bg-[#2f7a48]' : 'bg-[#e2e8f0]'
                              }`}
                          />
                        ) : null}
                      </div>

                      <div className="rounded-[22px] border border-[#eef1f5] bg-[#fbfcfe] px-4 py-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-[#162031]">{step.title}</p>
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${isCompleted
                                ? 'bg-[#e6f6ec] text-[#2f7a48]'
                                : isActive
                                  ? 'bg-[#e8f1fc] text-[#265F9C]'
                                  : 'bg-[#f0f2f5] text-[#8d95a3]'
                              }`}
                          >
                            {isCompleted ? 'Selesai' : isActive ? 'Aktif' : 'Menunggu'}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-[#7f8795]">{step.description}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6 lg:p-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[24px] font-bold text-[#162031]">Detail Pesanan</p>
                  <p className="mt-1 text-sm text-[#7f8795]">
                    Ringkasan item dan nominal pembayaran untuk pre order ini.
                  </p>
                </div>
                <span className="inline-flex w-fit rounded-full bg-[#e8f1fc] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#265F9C]">
                  {totalQuantity} item
                </span>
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
                    <p className="text-lg font-semibold text-[#162031]">Belum ada item pre order</p>
                  </div>
                )}
              </div>
            </section>
          </main>

          <aside className="space-y-6">
            <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6">
              <div className="rounded-[24px] border border-[#e6edf6] bg-white px-5 py-5 shadow-[0_12px_28px_rgba(27,36,52,0.06)]">
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#6f7b8c]">
                  Ringkasan Pembayaran
                </p>
                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Diskon</span>
                    <span>{discountAmount ? `- ${formatCurrency(discountAmount)}` : '-'}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>DP</span>
                    <span>{formatCurrency(downPayment)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6f7b8c]">
                    <span>Sisa pembayaran</span>
                    <span>{formatCurrency(remainingPayment)}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#e6edf6] pt-3 text-base font-semibold text-[#162031]">
                    <span>Total Pesanan</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-[24px] bg-[#f7f9fc] px-4 py-4">
                <p className="text-sm font-medium text-[#6f7787]">Langkah berikutnya</p>
                {paymentRejectionNotice ? (
                  <div className="mt-3 rounded-[20px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3">
                    <p className="text-sm font-semibold text-[#c24343]">
                      {paymentRejectionNotice.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[#c24343]">
                      {paymentRejectionNotice.description}
                    </p>
                  </div>
                ) : null}
                <p className="mt-2 text-lg font-semibold text-[#162031]">{statusMeta.statusLabel}</p>
                <p className="mt-2 text-sm leading-6 text-[#7f8795]">
                  {nextActionDescription}
                </p>
                {canPayDownPayment || canPayFullPayment ? (
                  <Button
                    onClick={handlePaymentAction}
                    className="mt-4 w-full rounded-[18px] py-3 shadow-[0_14px_26px_rgba(47,79,132,0.22)]"
                  >
                    {nextActionLabel}
                  </Button>
                ) : null}
                {canConfirmReceived ? (
                  <Button
                    onClick={handleConfirmReceived}
                    disabled={isConfirmingReceived}
                    className="mt-4 w-full rounded-[18px] py-3 shadow-[0_14px_26px_rgba(47,79,132,0.22)]"
                  >
                    {isConfirmingReceived ? 'Memproses...' : 'Sudah Diterima / Diambil'}
                  </Button>
                ) : null}
                {canAccessReceipt ? (
                  <Button
                    variant="outline"
                    className="mt-4 w-full rounded-[18px] py-3"
                    onClick={handleOpenReceipt}
                  >
                    Lihat Nota
                  </Button>
                ) : null}
                {confirmError ? (
                  <div className="mt-4 rounded-[18px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3 text-sm text-[#c24343]">
                    {confirmError}
                  </div>
                ) : null}
                {receiptError ? (
                  <div className="mt-4 rounded-[18px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3 text-sm text-[#c24343]">
                    {receiptError}
                  </div>
                ) : null}
              </div>
            </section>

            <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f1fc] text-[#265F9C]">
                  <FiMapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-[#162031]">Informasi Pengiriman</p>
                  <p className="text-sm text-[#7f8795]">Alamat pelanggan untuk pre order</p>
                </div>
              </div>

              <div className="mt-5 rounded-[22px] border border-[#e6ebf2] bg-[#fbfcfe] px-4 py-4">
                <p className="text-sm font-medium text-[#6f7787]">Alamat pemesan</p>
                <p className="mt-3 text-sm leading-7 text-[#162031]">{poState.address || '-'}</p>
              </div>
            </section>
          </aside>
        </div>
      </div>

      <OrderReceiptPreviewModal
        open={isReceiptModalOpen}
        order={receiptOrder}
        onClose={handleCloseReceipt}
        onPrint={handlePrintReceipt}
        isPrinting={isPrintingReceipt}
        errorMessage={receiptError}
      />
    </div>
  )
}

export default StatusPesananPoPage
