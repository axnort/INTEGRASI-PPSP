import apiClient, { getHeaders } from './api-client.js'
import { PENGELUARAN_BASE_PATH } from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const getPengeluaranListRequest = async (params = {}) =>
  (
    await apiClient.get(PENGELUARAN_BASE_PATH, {
      params: {
        paginate: toBooleanQueryValue(params.paginate),
        per_page: params.perPage,
        page: params.page,
        search: params.search,
        tanggal: params.tanggal,
        tanggal_dari: params.tanggalDari,
        tanggal_sampai: params.tanggalSampai,
        periode: params.periode,
        periode_dari: params.periodeDari,
        periode_sampai: params.periodeSampai,
        sort_by: params.sortBy,
        sort_direction: params.sortDirection,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getPengeluaranByIdRequest = async (pengeluaranId) =>
  (
    await apiClient.get(`${PENGELUARAN_BASE_PATH}/${pengeluaranId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createPengeluaranRequest = async (body) =>
  (await apiClient.post(PENGELUARAN_BASE_PATH, body)).data

const updatePengeluaranRequest = async (pengeluaranId, body) =>
  (await apiClient.patch(`${PENGELUARAN_BASE_PATH}/${pengeluaranId}`, body)).data

const deletePengeluaranRequest = async (pengeluaranId) =>
  (
    await apiClient.delete(`${PENGELUARAN_BASE_PATH}/${pengeluaranId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const storePengeluaranDetailRequest = async (pengeluaranId, body) =>
  (await apiClient.post(`${PENGELUARAN_BASE_PATH}/${pengeluaranId}/detail`, body)).data

const updatePengeluaranDetailRequest = async (pengeluaranId, detailId, body) =>
  (await apiClient.patch(`${PENGELUARAN_BASE_PATH}/${pengeluaranId}/detail/${detailId}`, body)).data

const deletePengeluaranDetailRequest = async (pengeluaranId, detailId) =>
  (
    await apiClient.delete(`${PENGELUARAN_BASE_PATH}/${pengeluaranId}/detail/${detailId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createPengeluaranRequest,
  deletePengeluaranRequest,
  deletePengeluaranDetailRequest,
  getPengeluaranByIdRequest,
  getPengeluaranListRequest,
  storePengeluaranDetailRequest,
  updatePengeluaranDetailRequest,
  updatePengeluaranRequest,
}
