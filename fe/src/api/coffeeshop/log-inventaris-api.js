import apiClient, { getHeaders } from './api-client.js'
import { LOG_INVENTARIS_COFFEESHOP_BASE_PATH } from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const getLogInventarisListRequest = async (filters = {}) =>
  (
    await apiClient.get(LOG_INVENTARIS_COFFEESHOP_BASE_PATH, {
      params: {
        paginate: toBooleanQueryValue(filters.paginate),
        page: filters.page,
        per_page: filters.perPage,
        search: filters.search,
        inventaris_id: filters.inventarisId,
        tanggal: filters.tanggal,
        tanggal_dari: filters.tanggalDari,
        tanggal_sampai: filters.tanggalSampai,
        status: filters.status,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getLogInventarisByIdRequest = async (logInventarisId) =>
  (
    await apiClient.get(`${LOG_INVENTARIS_COFFEESHOP_BASE_PATH}/${logInventarisId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createLogInventarisRequest = async (body) =>
  (await apiClient.post(LOG_INVENTARIS_COFFEESHOP_BASE_PATH, body)).data

const updateLogInventarisRequest = async (logInventarisId, body) =>
  (await apiClient.patch(`${LOG_INVENTARIS_COFFEESHOP_BASE_PATH}/${logInventarisId}`, body)).data

const deleteLogInventarisRequest = async (logInventarisId) =>
  (
    await apiClient.delete(`${LOG_INVENTARIS_COFFEESHOP_BASE_PATH}/${logInventarisId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createLogInventarisRequest,
  deleteLogInventarisRequest,
  getLogInventarisByIdRequest,
  getLogInventarisListRequest,
  updateLogInventarisRequest,
}
