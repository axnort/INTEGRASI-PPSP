import { normalizeStatusTrPenjualan } from './customerOrderHelpers.js'

const resolvePaymentRejectionNotice = (currentState, nextState) => {
  const normalizedStatus = normalizeStatusTrPenjualan(
    nextState?.statusPenjualan || currentState?.statusPenjualan,
  )

  if (normalizedStatus !== 'rejected') {
    return null
  }

  const nextValue = nextState || {}
  const currentValue = currentState || {}
  const isFullPaymentStage = [
    'awaiting_full_payment',
    'pending_full_confirmation',
    'full_payment_confirmed',
    'ready',
    'done',
    'selesai',
  ].includes(normalizeStatusTrPenjualan(currentValue.statusPenjualan))
    || Boolean(nextValue.paymentProofLunas || nextValue.paymentProofLunasUrl)

  return {
    stage: isFullPaymentStage ? 'full' : 'dp',
    title: isFullPaymentStage ? 'Pelunasan ditolak' : 'Pembayaran DP ditolak',
    description: isFullPaymentStage
      ? 'Petugas menolak pelunasan yang Anda kirim. Periksa kembali metode bayar atau bukti pembayaran lalu kirim ulang.'
      : 'Petugas menolak pembayaran DP yang Anda kirim. Periksa kembali metode bayar atau bukti pembayaran lalu kirim ulang.',
  }
}

export { resolvePaymentRejectionNotice }
