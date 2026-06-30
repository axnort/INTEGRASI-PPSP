import apiClient, { getHeaders } from './api-client.js'
import { KASIR_ORDER_BASE_PATH } from './api-routes.js'

const unwrapPayload = (payload) => {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data
  }

  return payload
}

const normalizeOrderParams = (params = {}) => ({
  search: params.search,
  status: params.status,
  jenis_penjualan: params.jenisPenjualan ?? params.jenis_penjualan ?? params.orderType,
})

const getKasirOrdersRequest = async (params) =>
  unwrapPayload(
    (
      await apiClient.get(KASIR_ORDER_BASE_PATH, {
        params: normalizeOrderParams(params),
        headers: getHeaders({ withJson: false }),
      })
    ).data,
  )

const getKasirOrderByIdRequest = async (orderId) =>
  unwrapPayload(
    (
      await apiClient.get(`${KASIR_ORDER_BASE_PATH}/${orderId}`, {
        headers: getHeaders({ withJson: false }),
      })
    ).data,
  )

const getKasirMenuOptionsRequest = async (params) =>
  unwrapPayload(
    (
      await apiClient.get(`${KASIR_ORDER_BASE_PATH}/menu-options`, {
        params,
        headers: getHeaders({ withJson: false }),
      })
    ).data,
  )

const createKasirOrderRequest = async (body) =>
  unwrapPayload((await apiClient.post(KASIR_ORDER_BASE_PATH, body)).data)

const updateKasirOrderRequest = async (orderId, body) =>
  unwrapPayload((await apiClient.patch(`${KASIR_ORDER_BASE_PATH}/${orderId}`, body)).data)

const verifyKasirOrderRequest = async (orderId) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/verify-order`, {})).data)

const rejectKasirOrderRequest = async (orderId) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/reject-order`, {})).data)

const verifyKasirPaymentRequest = async (orderId, body) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/verify-payment`, body)).data)

const rejectKasirPaymentRequest = async (orderId) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/reject-payment`, {})).data)

const markPreOrderReadyRequest = async (orderId) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/mark-ready`, {})).data)

const completePreOrderProcessingRequest = async (orderId) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/complete-processing`, {})).data)

const markPreOrderDoneRequest = async (orderId) =>
  unwrapPayload((await apiClient.post(`${KASIR_ORDER_BASE_PATH}/${orderId}/mark-done`, {})).data)

const updateOperationalOrderStatusRequest = async (orderId, body) =>
  unwrapPayload((await apiClient.patch(`${KASIR_ORDER_BASE_PATH}/${orderId}/status`, body)).data)

export {
  KASIR_ORDER_BASE_PATH as CASHIER_ORDER_BASE_PATH,
  completePreOrderProcessingRequest,
  createKasirOrderRequest,
  getKasirMenuOptionsRequest,
  getKasirOrderByIdRequest,
  getKasirOrdersRequest,
  markPreOrderDoneRequest,
  markPreOrderReadyRequest,
  rejectKasirOrderRequest,
  rejectKasirPaymentRequest,
  updateKasirOrderRequest,
  updateOperationalOrderStatusRequest,
  verifyKasirOrderRequest,
  verifyKasirPaymentRequest,
}
