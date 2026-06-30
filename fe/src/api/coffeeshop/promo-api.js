import apiClient, { getHeaders } from './api-client.js'
import { PROMO_BASE_PATH } from './api-routes.js'

const getPromoListRequest = async (params = {}) =>
  (
    await apiClient.get(PROMO_BASE_PATH, {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createPromoRequest = async (body, jenis) =>
  (await apiClient.post(PROMO_BASE_PATH, { ...body, jenis })).data

const updatePromoRequest = async (promoId, body, jenis) =>
  (await apiClient.put(`${PROMO_BASE_PATH}/${promoId}`, { ...body, jenis })).data

const deletePromoRequest = async (promoId, jenis) =>
  (
    await apiClient.delete(`${PROMO_BASE_PATH}/${promoId}`, {
      params: {
        jenis,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createPromoRequest,
  deletePromoRequest,
  getPromoListRequest,
  updatePromoRequest,
}
