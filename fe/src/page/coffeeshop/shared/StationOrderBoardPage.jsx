import { useEffect, useMemo, useState } from 'react'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import Chips from './components/Chips.jsx'
import CashierPaymentVerificationModal from './components/CashierPaymentVerificationModal.jsx'
import PreOrderVerificationModal from './components/PreOrderVerificationModal.jsx'
import StationOrderCard from './components/StationOrderCard.jsx'
import CompactPagination from './components/CompactPagination.jsx'
import {
  completePreOrderProcessingRequest,
  getKasirOrdersRequest,
  markPreOrderDoneRequest,
  markPreOrderReadyRequest,
  rejectKasirOrderRequest,
  rejectKasirPaymentRequest,
  updateOperationalOrderStatusRequest,
  verifyKasirOrderRequest,
  verifyKasirPaymentRequest,
} from '../../../api/coffeeshop/kasir-order-api.js'
import {
  openReceiptPrintWindow,
  printOrderReceipt,
} from '../pelanggan/utils/cashierReceiptPrinter.js'

const STATUS_LABEL_BY_VALUE = {
  all: 'Semua Status',
  pending: 'Menunggu Pembayaran',
  verified: 'Terverifikasi',
  rejected: 'Ditolak',
  pending_dp_confirmation: 'Menunggu Konfirmasi DP',
  paid_dp: 'DP Dibayar',
  paid: 'Sudah Dibayar',
  processing: 'Sedang Diproses',
  awaiting_full_payment: 'Menunggu Pelunasan',
  pending_full_confirmation: 'Menunggu Konfirmasi Pelunasan',
  full_payment_confirmed: 'Pelunasan Terkonfirmasi',
  ready: 'Siap',
  done: 'Selesai',
  expired: 'Kedaluwarsa',
}

const createStatusOptions = (statusValues = []) =>
  statusValues.map((value) => ({
    label: STATUS_LABEL_BY_VALUE[value] || value,
    value,
  }))

const ORDER_TYPE_OPTIONS = [
  { label: 'Semua Jenis', value: 'all' },
  { label: 'Dine In', value: 'dine_in' },
  { label: 'Pre-Order', value: 'pre_order' },
]

const ALLOWED_CASHIER_PAYMENT_METHODS = new Set(['Tunai', 'QRIS'])

const resolveCashierPaymentMethod = (value) => {
  const method = String(value ?? '').trim()

  return ALLOWED_CASHIER_PAYMENT_METHODS.has(method) ? method : 'Tunai'
}

const CASHIER_DINE_IN_STATUS_OPTIONS = createStatusOptions([
  'all',
  'pending',
  'paid',
  'processing',
  'ready',
  'done',
])

const CASHIER_PRE_ORDER_STATUS_OPTIONS = createStatusOptions([
  'all',
  'pending',
  'verified',
  'rejected',
  'pending_dp_confirmation',
  'paid_dp',
  'processing',
  'awaiting_full_payment',
  'pending_full_confirmation',
  'full_payment_confirmed',
  'ready',
  'done',
]).map((opt) => (opt.value === 'pending' ? { ...opt, label: 'Menunggu Verifikasi' } : opt))

const KITCHEN_BARISTA_ALL_STATUS_OPTIONS = createStatusOptions([
  'all',
  'paid',
  'paid_dp',
  'processing',
  'awaiting_full_payment',
  'full_payment_confirmed',
  'ready',
  'done',
])

const KITCHEN_BARISTA_DINE_IN_STATUS_OPTIONS = createStatusOptions([
  'all',
  'paid',
  'processing',
  'ready',
  'done',
])

const KITCHEN_BARISTA_PRE_ORDER_STATUS_OPTIONS = createStatusOptions([
  'all',
  'paid_dp',
  'processing',
  'awaiting_full_payment',
  'full_payment_confirmed',
  'ready',
  'done',
])

const WAITER_ALL_STATUS_OPTIONS = [
  { label: 'Semua Status', value: 'all' },
  { label: 'Sedang Diproses', value: 'processing' },
  { label: 'Menunggu Pelunasan', value: 'awaiting_full_payment' },
  { label: 'Pelunasan Terkonfirmasi', value: 'full_payment_confirmed' },
  { label: 'Siap Disajikan', value: 'ready' },
  { label: 'Selesai', value: 'done' },
]

const WAITER_DINE_IN_STATUS_OPTIONS = [
  { label: 'Semua Status', value: 'all' },
  { label: 'Sedang Diproses', value: 'processing' },
  { label: 'Siap Disajikan', value: 'ready' },
  { label: 'Selesai', value: 'done' },
]

const WAITER_PRE_ORDER_STATUS_OPTIONS = [
  { label: 'Semua Status', value: 'all' },
  { label: 'Sedang Diproses', value: 'processing' },
  { label: 'Menunggu Pelunasan', value: 'awaiting_full_payment' },
  { label: 'Pelunasan Terkonfirmasi', value: 'full_payment_confirmed' },
  { label: 'Siap Diambil', value: 'ready' },
  { label: 'Sudah Diambil', value: 'done' },
]

const boardPageMeta = {
  cashier_dine_in: {
    title: 'Pesanan Dine In',
    subtitle: 'Pantau seluruh status pesanan dine in dan verifikasi pembayaran dari kartu pesanan.',
    summaryLabel: 'pesanan dine in',
    emptyLabel: 'Belum ada pesanan dine in pada status ini.',
    successLabel: 'Status pesanan berhasil diperbarui.',
    readOnlyLabel: 'Tidak ada tindakan kasir untuk status ini.',
  },
  cashier_pre_order: {
    title: 'Pesanan Pre-Order',
    subtitle: 'Pantau seluruh status pesanan pre-order, termasuk verifikasi pesanan dan pembayaran.',
    summaryLabel: 'pesanan pre-order',
    emptyLabel: 'Belum ada pesanan pre-order pada status ini.',
    successLabel: 'Status pesanan berhasil diperbarui.',
    readOnlyLabel: 'Tidak ada tindakan kasir untuk status ini.',
  },
  kitchen: {
    title: 'Pesanan Kitchen',
    subtitle: 'Pantau dan proses pesanan makanan yang sudah masuk ke antrian kitchen.',
    summaryLabel: 'pesanan makanan',
    emptyLabel: 'Belum ada pesanan makanan pada status ini.',
    successLabel: 'Pesanan kitchen berhasil diperbarui.',
    readOnlyLabel: 'Halaman ini hanya menampilkan status pesanan kitchen.',
  },
  barista: {
    title: 'Pesanan Barista',
    subtitle: 'Pantau dan proses pesanan minuman yang sudah masuk ke antrian barista.',
    summaryLabel: 'pesanan minuman',
    emptyLabel: 'Belum ada pesanan minuman pada status ini.',
    successLabel: 'Pesanan barista berhasil diperbarui.',
    readOnlyLabel: 'Halaman ini hanya menampilkan status pesanan barista.',
  },
  waiter: {
    title: 'Pesanan Waiter',
    subtitle: 'Pantau pesanan yang sudah siap disajikan atau sudah diserahkan ke pelanggan.',
    summaryLabel: 'pesanan makanan dan minuman',
    emptyLabel: 'Belum ada pesanan makanan atau minuman pada status ini.',
    successLabel: 'Pesanan waiter berhasil diperbarui.',
    readOnlyLabel: 'Halaman ini hanya menampilkan status pesanan waiter.',
  },
}

const resolveInitialStatus = () => 'all'

const resolveStationStatusOptions = (station, orderType) => {
  if (station === 'waiter') {
    if (orderType === 'dine_in') {
      return WAITER_DINE_IN_STATUS_OPTIONS
    }

    if (orderType === 'pre_order') {
      return WAITER_PRE_ORDER_STATUS_OPTIONS
    }

    return WAITER_ALL_STATUS_OPTIONS
  }

  if (orderType === 'dine_in') {
    return KITCHEN_BARISTA_DINE_IN_STATUS_OPTIONS
  }

  if (orderType === 'pre_order') {
    return KITCHEN_BARISTA_PRE_ORDER_STATUS_OPTIONS
  }

  return KITCHEN_BARISTA_ALL_STATUS_OPTIONS
}

const isDrinkCategory = (value) => {
  const normalizedValue = String(value ?? '').trim().toLowerCase()

  return (
    normalizedValue.includes('minum')
    || normalizedValue.includes('drink')
    || normalizedValue.includes('beverage')
  )
}

const itemMatchesStation = (item, station) => {
  if (station === 'waiter') {
    return true
  }

  return station === 'barista'
    ? isDrinkCategory(item?.category)
    : !isDrinkCategory(item?.category)
}

const stationStatusToDetailStatus = (status) => {
  const normalizedStatus = String(status ?? '').trim().toLowerCase()

  if (normalizedStatus === 'paid' || normalizedStatus === 'paid_dp') {
    return 'queued'
  }

  if (normalizedStatus === 'processing') {
    return 'processing'
  }

  if (
    normalizedStatus === 'ready'
    || normalizedStatus === 'awaiting_full_payment'
    || normalizedStatus === 'full_payment_confirmed'
    || normalizedStatus === 'done'
  ) {
    return 'completed'
  }

  return ''
}

const mapApiOrderToBoardOrder = ({
  order = {},
  station = 'kitchen',
  viewMode = 'station',
}) => {
  const shouldFilterItems = viewMode === 'station' && station !== 'waiter'
  const items = Array.isArray(order?.items)
    ? shouldFilterItems
      ? order.items.filter((item) => itemMatchesStation(item, station))
      : order.items
    : []

  return {
    id: order?.id,
    displayOrderId: String(order?.transactionId ?? order?.ID_TR_PENJUALAN ?? order?.id ?? '-'),
    orderNumber: order?.orderNumber || order?.ORDER_NUMBER || `TRX-${String(order?.transactionId ?? order?.ID_TR_PENJUALAN ?? order?.id ?? 0).padStart(4, '0')}`,
    customerName: order?.customerName || 'Pelanggan',
    type: order?.type || 'dine_in',
    typeLabel: order?.typeLabel || 'Dine In',
    status: order?.STATUS_TR_PENJUALAN || order?.status || 'paid',
    statusLabel: order?.STATUS_LABEL || order?.statusLabel || 'Dibayar',
    submittedAt: order?.submittedAt || '',
    address: order?.address || order?.ALAMAT_PEMBELI || '',
    paymentMethod: resolveCashierPaymentMethod(order?.paymentMethod),
    paymentProofDp: order?.paymentProofDp || order?.BUKTI_DP || '',
    paymentProofDpUrl: order?.paymentProofDpUrl || order?.BUKTI_DP_URL || '',
    paymentProofLunas: order?.paymentProofLunas || order?.BUKTI_LUNAS || '',
    paymentProofLunasUrl: order?.paymentProofLunasUrl || order?.BUKTI_LUNAS_URL || '',
    totalPrice: Number(order?.totalPrice || 0),
    downPayment: Number(order?.downPayment || 0),
    discountAmount: Number(order?.discountAmount || 0),
    canVerifyOrder: Boolean(order?.canVerifyOrder),
    canRejectOrder: Boolean(order?.canRejectOrder),
    canVerifyPayment: Boolean(order?.canVerifyPayment),
    canRejectPayment: Boolean(order?.canRejectPayment),
    canCompleteProcess: Boolean(order?.canCompleteProcess),
    canMarkReady: Boolean(order?.canMarkReady),
    canMarkDone: Boolean(order?.canMarkDone),
    items: items.map((item) => ({
      id: item?.id,
      name: item?.name || 'Item',
      qty: Number(item?.qty || 0),
      category: item?.category || '',
      unitPrice: Number(item?.unitPrice || 0),
      lineTotal: Number(item?.lineTotal || 0),
      detailStatus: item?.detailStatus || 'queued',
    })),
    raw: order,
  }
}

const buildCashierActions = (order) => {
  const actions = []

  if (order?.canRejectOrder) {
    actions.push({
      id: 'reject_order',
      label: 'Tolak',
      loadingLabel: 'Menolak...',
      variant: 'secondary',
    })
  }

  if (order?.canVerifyOrder) {
    actions.push({
      id: 'verify_order',
      label: 'Verifikasi',
      loadingLabel: 'Memverifikasi...',
      variant: 'primary',
    })
  }

  if (order?.canRejectPayment) {
    actions.push({
      id: 'reject_payment',
      label: 'Tolak Pembayaran',
      loadingLabel: 'Menolak...',
      variant: 'secondary',
    })
  }

  if (order?.canVerifyPayment) {
    if (order?.type === 'dine_in') {
      actions.push({
        id: 'print_receipt',
        label: 'Cetak Nota',
        loadingLabel: 'Mencetak...',
        variant: 'outline',
      })
    }

    actions.push({
      id: 'verify_payment',
      label: order?.type === 'pre_order' ? 'Verifikasi Pembayaran' : 'Payment',
      loadingLabel: 'Memverifikasi...',
      variant: 'primary',
    })
  }

  if (order?.canCompleteProcess) {
    actions.push({
      id: 'complete_processing',
      label: 'Selesai Disiapkan',
      loadingLabel: 'Menyimpan...',
      variant: 'primary',
    })
  }

  if (order?.canMarkReady) {
    actions.push({
      id: 'mark_ready',
      label: 'Siap Diantar / Diambil',
      loadingLabel: 'Menyimpan...',
      variant: 'primary',
    })
  }

  if (order?.canMarkDone && order?.type !== 'pre_order') {
    actions.push({
      id: 'mark_done',
      label: 'Sudah Diterima / Diambil',
      loadingLabel: 'Menyimpan...',
      variant: 'primary',
    })
  }

  return actions
}

function StationOrderBoardPage({
  station = 'kitchen',
  orderType = 'all',
  viewMode = 'station',
  readOnly = false,
}) {
  const alert = useAlert()
  const { role: authRole = '' } = useCoffeeshopAuth()
  const isCashierView = viewMode === 'cashier'
  const pageMetaKey =
    isCashierView
      ? orderType === 'pre_order'
        ? 'cashier_pre_order'
        : 'cashier_dine_in'
      : station
  const pageMeta = boardPageMeta[pageMetaKey] ?? boardPageMeta.kitchen
  const [activeOrderType, setActiveOrderType] = useState(orderType)
  const resolvedOrderType = isCashierView ? orderType : activeOrderType
  const statusOptions = useMemo(() => {
    if (isCashierView) {
      return resolvedOrderType === 'pre_order'
        ? CASHIER_PRE_ORDER_STATUS_OPTIONS
        : CASHIER_DINE_IN_STATUS_OPTIONS
    }

    return resolveStationStatusOptions(station, resolvedOrderType)
  }, [isCashierView, resolvedOrderType, station])
  const [activeStatus, setActiveStatus] = useState(() => resolveInitialStatus(orderType, station))
  const [orders, setOrders] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [submittingState, setSubmittingState] = useState({
    orderId: '',
    actionId: '',
  })
  const [reloadKey, setReloadKey] = useState(0)
  const [paymentModalState, setPaymentModalState] = useState({
    open: false,
    order: null,
    paymentMethod: 'Tunai',
    error: '',
  })
  const [preOrderReviewModalState, setPreOrderReviewModalState] = useState({
    open: false,
    order: null,
    error: '',
  })
  const isReadOnly = readOnly || (viewMode !== 'cashier' && authRole === 'guru_koordinator')

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setActiveOrderType(orderType)
      setActiveStatus('all')
      setCurrentPage(1)
    }, 0)

    return () => window.clearTimeout(timerId)
  }, [orderType])

  useEffect(() => {
    let isCancelled = false
    const timerId = window.setTimeout(() => {
      setIsLoading(true)
      setPageError('')

      getKasirOrdersRequest({
        search: searchQuery || undefined,
        status: activeStatus,
        jenisPenjualan: resolvedOrderType,
      })
        .then(({ orders: nextOrders }) => {
            if (isCancelled) return

            const mappedOrders = (Array.isArray(nextOrders) ? nextOrders : [])
              .map((order) =>
                mapApiOrderToBoardOrder({
                  order,
                  station,
                  viewMode,
                }),
              )
              .map((order) => {
                if (activeStatus === 'all') {
                  return order
                }

                if (viewMode === 'station' && station !== 'waiter') {
                  const targetDetailStatus = stationStatusToDetailStatus(activeStatus)

                  return {
                    ...order,
                    items: targetDetailStatus
                      ? order.items.filter(
                          (item) => item.detailStatus === targetDetailStatus,
                        )
                      : order.items,
                  }
                }

                return order
              })
              .filter((order) => order.items.length > 0)
              .filter((order) => {
                if (activeStatus === 'all') {
                  return true
                }

                if (viewMode === 'station' && station !== 'waiter') {
                  return true
                }

                return order.status === activeStatus
              })

            setOrders(mappedOrders)
          })
        .catch((error) => {
          if (isCancelled) return

          setOrders([])
          setPageError(error?.message || 'Gagal memuat daftar pesanan.')
        })
        .finally(() => {
          if (!isCancelled) {
            setIsLoading(false)
          }
        })
    }, 0)

    return () => {
      isCancelled = true
      window.clearTimeout(timerId)
    }
  }, [activeStatus, reloadKey, resolvedOrderType, searchQuery, station, viewMode])

  const totalPages = Math.max(1, Math.ceil(orders.length / pageSize))
  const resolvedCurrentPage = Math.min(currentPage, totalPages)
  const paginatedOrders = useMemo(
    () =>
      orders.slice(
        (resolvedCurrentPage - 1) * pageSize,
        resolvedCurrentPage * pageSize,
      ),
    [orders, resolvedCurrentPage, pageSize],
  )

  const handleStatusChange = (value) => {
    setActiveStatus(value)
    setCurrentPage(1)
  }

  const handleOrderTypeChange = (value) => {
    if (isCashierView) {
      return
    }

    setActiveOrderType(value)
    setActiveStatus(resolveInitialStatus(value, station))
    setCurrentPage(1)
  }

  const handleSearchSubmit = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const beginSubmit = (orderId, actionId) => {
    setSubmittingState({
      orderId: String(orderId || ''),
      actionId: String(actionId || ''),
    })
  }

  const endSubmit = () => {
    setSubmittingState({
      orderId: '',
      actionId: '',
    })
  }

  const refreshBoard = () => {
    setReloadKey((currentValue) => currentValue + 1)
  }

  const handleAdvanceStatus = async (order, nextStatus) => {
    if (!order?.id || !nextStatus || isReadOnly) {
      return
    }

    beginSubmit(order.id, 'advance_status')

    try {
      const payload =
        station === 'waiter'
          ? { STATUS_TR_PENJUALAN: nextStatus }
          : { STATUS_DETAIL: nextStatus }

      await updateOperationalOrderStatusRequest(order.id, {
        ...payload,
        ...(authRole === 'guru_koordinator' ? { STATION: station } : {}),
      })

      alert.success(pageMeta.successLabel)
      refreshBoard()
    } catch (error) {
      alert.error(error?.message || 'Gagal memperbarui status pesanan.')
    } finally {
      endSubmit()
    }
  }

  const handleCashierAction = async (order, actionId) => {
    if (!order?.id || !actionId || isReadOnly) {
      return
    }

    if (actionId === 'print_receipt') {
      try {
        const printWindow = openReceiptPrintWindow(order.orderNumber || order.displayOrderId)

        if (!printWindow) {
          throw new Error('Popup cetak diblokir browser. Izinkan pop-up untuk mencetak nota.')
        }

        printOrderReceipt(printWindow, {
          ...order,
          orderNumber: order.orderNumber || order.displayOrderId,
        })
      } catch (error) {
        alert.error(error?.message || 'Nota belum berhasil dicetak.')
      }

      return
    }

    if (actionId === 'verify_payment') {
      setPaymentModalState({
        open: true,
        order,
        paymentMethod: resolveCashierPaymentMethod(order?.paymentMethod),
        error: '',
      })
      return
    }

    if (actionId === 'verify_order' && order?.type === 'pre_order') {
      setPreOrderReviewModalState({
        open: true,
        order,
        error: '',
      })
      return
    }

    const actionMeta = {
      verify_order: {
        title: 'Verifikasi Pesanan',
        message: `Pesanan ID ${order.displayOrderId || order.orderNumber} akan diverifikasi dan siap lanjut ke proses pembayaran.`,
        confirmText: 'Verifikasi',
        confirmClassName: 'btn-primary',
        request: () => verifyKasirOrderRequest(order.id),
        successMessage: 'Pesanan berhasil diverifikasi.',
      },
      reject_order: {
        title: 'Tolak Pesanan',
        message: `Pesanan ID ${order.displayOrderId || order.orderNumber} akan ditolak dari antrian kasir.`,
        confirmText: 'Tolak Pesanan',
        confirmClassName: 'btn-danger',
        request: () => rejectKasirOrderRequest(order.id),
        successMessage: 'Pesanan berhasil ditolak.',
      },
      reject_payment: {
        title: 'Tolak Pembayaran',
        message: `Konfirmasi pembayaran untuk ID ${order.displayOrderId || order.orderNumber} akan dikembalikan ke antrian kasir.`,
        confirmText: 'Tolak Pembayaran',
        confirmClassName: 'btn-danger',
        request: () => rejectKasirPaymentRequest(order.id),
        successMessage: 'Konfirmasi pembayaran berhasil ditolak.',
      },
      complete_processing: {
        title: 'Selesaikan Persiapan',
        message: `Pesanan ID ${order.displayOrderId || order.orderNumber} akan ditandai selesai disiapkan dan masuk ke tahap pelunasan.`,
        confirmText: 'Selesai Disiapkan',
        confirmClassName: 'btn-primary',
        request: () => completePreOrderProcessingRequest(order.id),
        successMessage: 'Pre order berhasil ditandai selesai disiapkan.',
      },
      mark_ready: {
        title: 'Tandai Siap Diantar / Diambil',
        message: `Pesanan ID ${order.displayOrderId || order.orderNumber} akan ditandai siap diserahkan ke pelanggan.`,
        confirmText: 'Tandai Siap',
        confirmClassName: 'btn-primary',
        request: () => markPreOrderReadyRequest(order.id),
        successMessage: 'Pre order berhasil ditandai siap diantar atau diambil.',
      },
      mark_done: {
        title: 'Tandai Sudah Diterima / Diambil',
        message: `Pesanan ID ${order.displayOrderId || order.orderNumber} akan ditandai sudah diterima atau diambil pelanggan.`,
        confirmText: 'Selesai',
        confirmClassName: 'btn-primary',
        request: () => markPreOrderDoneRequest(order.id),
        successMessage: 'Pre order berhasil ditandai sudah diterima atau diambil.',
      },
    }[actionId]

    if (!actionMeta) {
      return
    }

    const isConfirmed = await alert.confirm({
      title: actionMeta.title,
      message: actionMeta.message,
      confirmText: actionMeta.confirmText,
      confirmClassName: actionMeta.confirmClassName,
    })

    if (!isConfirmed) {
      return
    }

    beginSubmit(order.id, actionId)

    try {
      await actionMeta.request()
      alert.success(actionMeta.successMessage)
      refreshBoard()
    } catch (error) {
      alert.error(error?.message || 'Tindakan pesanan belum berhasil diproses.')
    } finally {
      endSubmit()
    }
  }

  const closePaymentModal = (force = false) => {
    if (!force && submittingState.actionId === 'verify_payment_modal') {
      return
    }

    setPaymentModalState({
      open: false,
      order: null,
      paymentMethod: 'Tunai',
      error: '',
    })
  }

  const closePreOrderReviewModal = (force = false) => {
    if (
      !force
      && ['verify_order_modal', 'reject_order_modal'].includes(submittingState.actionId)
    ) {
      return
    }

    setPreOrderReviewModalState({
      open: false,
      order: null,
      error: '',
    })
  }

  const handleSubmitPreOrderReview = async (actionId) => {
    const order = preOrderReviewModalState.order

    if (!order?.id || isReadOnly) {
      return
    }

    const actionMeta = {
      verify_order_modal: {
        request: () => verifyKasirOrderRequest(order.id),
        successMessage: 'Pesanan berhasil diverifikasi.',
      },
      reject_order_modal: {
        request: () => rejectKasirOrderRequest(order.id),
        successMessage: 'Pesanan berhasil ditolak.',
      },
    }[actionId]

    if (!actionMeta) {
      return
    }

    beginSubmit(order.id, actionId)

    try {
      await actionMeta.request()
      closePreOrderReviewModal(true)
      alert.success(actionMeta.successMessage)
      refreshBoard()
    } catch (error) {
      const message = error?.message || 'Tindakan pesanan belum berhasil diproses.'

      setPreOrderReviewModalState((currentValue) => ({
        ...currentValue,
        error: message,
      }))
    } finally {
      endSubmit()
    }
  }

  const handleSubmitPaymentVerification = async () => {
    if (!paymentModalState.order?.id || isReadOnly) {
      return
    }

    beginSubmit(paymentModalState.order.id, 'verify_payment_modal')

    try {
      await verifyKasirPaymentRequest(paymentModalState.order.id, {
        METODE_BAYAR: resolveCashierPaymentMethod(paymentModalState.paymentMethod),
      })

      closePaymentModal(true)
      alert.success('Pembayaran berhasil diverifikasi.')
      refreshBoard()
    } catch (error) {
      const message = error?.message || 'Verifikasi pembayaran belum berhasil diproses.'

      setPaymentModalState((currentValue) => ({
        ...currentValue,
        error: message,
      }))
    } finally {
      endSubmit()
    }
  }

  const emptyMessage = searchQuery
    ? `Tidak ada pesanan yang cocok dengan pencarian "${searchQuery}".`
    : pageMeta.emptyLabel

  return (
    <div className="d-flex min-h-full flex-1 flex-column gap-3 p-3 p-lg-4">
      <section className="adminlte-card card border-0 shadow-sm">
        <div className="adminlte-card-body d-flex flex-column gap-3 p-3 p-lg-4">
        <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          {!isCashierView && station !== 'kitchen' && station !== 'barista' && station !== 'waiter' ? (
            <div className="d-flex flex-column flex-md-row gap-3">
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8b98ad]">
                  Jenis Pesanan
                </p>
                <Chips
                  items={ORDER_TYPE_OPTIONS}
                  active={resolvedOrderType}
                  onChange={handleOrderTypeChange}
                />
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8b98ad]">
                  Status Pesanan
                </p>
                <select
                  className="form-select form-select-sm"
                  style={{ width: '200px' }}
                  value={activeStatus}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8b98ad]">
                Status Pesanan
              </p>
              <select
                className="form-select form-select-sm"
                style={{ width: '200px' }}
                value={activeStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="d-flex w-100 justify-content-end ms-lg-auto">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onSearch={handleSearchSubmit}
              placeholder="Cari pesanan..."
            />
          </div>
        </div>

        <div className="rounded border border-[#e9ecef] bg-white p-3 p-lg-4">
          {isLoading ? (
            <div className="grid min-h-[320px] place-items-center rounded-[24px] border border-dashed border-[#dbe4f0] bg-[#f9fbfd] px-6 text-center">
              <div className="max-w-md">
                <h3 className="text-lg font-semibold text-[#1b2434]">
                  Memuat daftar pesanan
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#6d7686]">
                  Sistem sedang mengambil antrian operasional terbaru.
                </p>
              </div>
            </div>
          ) : pageError ? (
            <div className="grid min-h-[320px] place-items-center rounded-[24px] border border-dashed border-[#f0d3d6] bg-[#fff6f6] px-6 text-center">
              <div className="max-w-md">
                <h3 className="text-lg font-semibold text-[#9f2435]">
                  Gagal memuat pesanan
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#b64555]">{pageError}</p>
              </div>
            </div>
          ) : paginatedOrders.length ? (
            <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {paginatedOrders.map((order) => (
                <StationOrderCard
                  key={order.id}
                  order={order}
                  station={station}
                  viewMode={viewMode}
                  cashierActions={viewMode === 'cashier' ? buildCashierActions(order) : []}
                  onCashierAction={handleCashierAction}
                  onAdvanceStatus={handleAdvanceStatus}
                  isSubmitting={submittingState.orderId === String(order.id)}
                  submittingActionId={submittingState.actionId}
                  readOnly={isReadOnly}
                  readOnlyLabel={pageMeta.readOnlyLabel}
                />
              ))}
            </div>
          ) : (
            <div className="grid min-h-[320px] place-items-center rounded-[24px] border border-dashed border-[#dbe4f0] bg-[#f9fbfd] px-6 text-center">
              <div className="max-w-md">
                <h3 className="text-lg font-semibold text-[#1b2434]">
                  Belum ada pesanan
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#6d7686]">
                  {emptyMessage}
                </p>
              </div>
            </div>
          )}

          <div className="mt-4">
            <CompactPagination
              currentPage={resolvedCurrentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={orders.length}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>
        </div>
      </section>

      <CashierPaymentVerificationModal
        show={paymentModalState.open}
        order={paymentModalState.order}
        paymentMethod={paymentModalState.paymentMethod}
        error={paymentModalState.error}
        isSubmitting={submittingState.actionId === 'verify_payment_modal'}
        onClose={closePaymentModal}
        onPaymentMethodChange={(value) =>
          setPaymentModalState((currentValue) => ({
            ...currentValue,
            paymentMethod: value,
            error: '',
          }))
        }
        onSubmit={handleSubmitPaymentVerification}
      />

      <PreOrderVerificationModal
        show={preOrderReviewModalState.open}
        order={preOrderReviewModalState.order}
        error={preOrderReviewModalState.error}
        isSubmitting={
          submittingState.actionId === 'verify_order_modal'
          || submittingState.actionId === 'reject_order_modal'
        }
        submittingAction={submittingState.actionId}
        onClose={closePreOrderReviewModal}
        onReject={() => handleSubmitPreOrderReview('reject_order_modal')}
        onVerify={() => handleSubmitPreOrderReview('verify_order_modal')}
      />
    </div>
  )
}

export default StationOrderBoardPage
