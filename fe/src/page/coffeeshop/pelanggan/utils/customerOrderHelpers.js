const normalizeCustomerOrderKey = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()

const normalizeStatusTrPenjualan = (value) =>
  String(value ?? '').trim().toLowerCase()

const normalizeOrderTypeValue = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')

const isJenisPenjualanPreOrder = (value) =>
  normalizeOrderTypeValue(
    typeof value === 'object' && value !== null
      ? value.orderType || value.orderTypeValue || value.JENIS_PENJUALAN || value.JENIS_PENJUALAN_KEY
      : value,
  ) === 'pre_order'

const getJenisPenjualanKey = (value) =>
  isJenisPenjualanPreOrder(value) ? 'pre_order' : 'dine_in'

const getJenisPenjualanLabel = (value) =>
  isJenisPenjualanPreOrder(value) ? 'Pre-Order' : 'Dine In'

const getCustomerOrderKey = (value = {}) => {
  if (typeof value === 'string') {
    return normalizeCustomerOrderKey(value)
  }

  const explicitOrderKey = normalizeCustomerOrderKey(
    value.orderKey || value.accessCode || value.sessionToken || value.orderNumber,
  )

  if (explicitOrderKey) {
    return explicitOrderKey
  }

  const tableNumber = Number(value.tableNumber || value.table_number || 0)

  return tableNumber > 0 ? `table-${tableNumber}` : ''
}

const getCustomerOrderNumber = (value = {}) =>
  String(
    value.orderNumber || value.transactionId || value.ID_TR_PENJUALAN || '-',
  ).trim() || '-'

export {
  getCustomerOrderKey,
  getCustomerOrderNumber,
  getJenisPenjualanKey,
  getJenisPenjualanLabel,
  isJenisPenjualanPreOrder,
  normalizeCustomerOrderKey,
  normalizeStatusTrPenjualan,
}
