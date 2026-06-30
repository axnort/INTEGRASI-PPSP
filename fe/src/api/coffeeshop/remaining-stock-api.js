import apiClient, { getHeaders } from './api-client.js'
import {
  STOK_MENU_BASE_PATH,
  STOK_MENU_LATEST_PATH,
} from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const getRemainingStockRowsRequest = async (filters = {}) =>
  (
    await apiClient.get(STOK_MENU_BASE_PATH, {
      params: {
        paginate: toBooleanQueryValue(filters.paginate),
        per_page: filters.perPage,
        page: filters.page,
        search: filters.search,
        menu_id: filters.menuId,
        tanggal: filters.tanggal,
        tanggal_dari: filters.tanggalDari,
        tanggal_sampai: filters.tanggalSampai,
        sort_by: filters.sortBy,
        sort_direction: filters.sortDirection,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getLatestRemainingStockRowsRequest = async (filters = {}) =>
  (
    await apiClient.get(STOK_MENU_LATEST_PATH, {
      params: {
        paginate: toBooleanQueryValue(filters.paginate),
        per_page: filters.perPage,
        page: filters.page,
        search: filters.search,
        category: filters.category,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getRemainingStockByIdRequest = async (stockMenuId) =>
  (
    await apiClient.get(`${STOK_MENU_BASE_PATH}/${stockMenuId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createRemainingStockRequest = async (body) =>
  (await apiClient.post(STOK_MENU_BASE_PATH, body)).data

const updateRemainingStockRequest = async (stockMenuId, body) =>
  (await apiClient.patch(`${STOK_MENU_BASE_PATH}/${stockMenuId}`, body)).data

const deleteRemainingStockRequest = async (stockMenuId) =>
  (
    await apiClient.delete(`${STOK_MENU_BASE_PATH}/${stockMenuId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createRemainingStockRequest,
  deleteRemainingStockRequest,
  getLatestRemainingStockRowsRequest,
  getRemainingStockByIdRequest,
  getRemainingStockRowsRequest,
  updateRemainingStockRequest,
}
