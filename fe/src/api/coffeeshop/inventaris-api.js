import apiClient, { getHeaders } from './api-client.js'
import {
  INVENTARIS_COFFEESHOP_BASE_PATH,
  INVENTARIS_COFFEESHOP_REFERENCE_PATH,
} from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const getInventarisListRequest = async (filters = {}) =>
  (
    await apiClient.get(INVENTARIS_COFFEESHOP_BASE_PATH, {
      params: {
        paginate: toBooleanQueryValue(filters.paginate),
        page: filters.page,
        per_page: filters.perPage,
        search: filters.search,
        status: filters.status,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getInventarisReferenceListRequest = async () =>
  (
    await apiClient.get(INVENTARIS_COFFEESHOP_REFERENCE_PATH, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getInventarisByIdRequest = async (inventarisId) =>
  (
    await apiClient.get(`${INVENTARIS_COFFEESHOP_BASE_PATH}/${inventarisId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createInventarisRequest = async (body) =>
  (await apiClient.post(INVENTARIS_COFFEESHOP_BASE_PATH, body)).data

const updateInventarisRequest = async (inventarisId, body) =>
  (await apiClient.patch(`${INVENTARIS_COFFEESHOP_BASE_PATH}/${inventarisId}`, body)).data

const deleteInventarisRequest = async (inventarisId) =>
  (
    await apiClient.delete(`${INVENTARIS_COFFEESHOP_BASE_PATH}/${inventarisId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createInventarisRequest,
  deleteInventarisRequest,
  getInventarisByIdRequest,
  getInventarisListRequest,
  getInventarisReferenceListRequest,
  updateInventarisRequest,
}
