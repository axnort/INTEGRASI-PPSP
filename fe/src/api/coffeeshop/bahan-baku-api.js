import apiClient, { getHeaders } from './api-client.js'
import { toBooleanQueryValue } from './query-utils.js'

const BAHAN_BAKU_BASE_PATH = '/bahan-baku'

const getBahanBakuListRequest = async (search = '', options = {}) =>
  (
    await apiClient.get(BAHAN_BAKU_BASE_PATH, {
      params: {
        paginate: toBooleanQueryValue(options.paginate),
        per_page: options.perPage,
        page: options.page,
        search,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getBahanBakuByIdRequest = async (bahanBakuId) =>
  (
    await apiClient.get(`${BAHAN_BAKU_BASE_PATH}/${bahanBakuId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getIngredientStockDurationMetricsRequest = async (observationDays) =>
  (
    await apiClient.get(`${BAHAN_BAKU_BASE_PATH}/predictions/stock-duration/metrics`, {
      params: {
        observation_days: observationDays,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const predictIngredientStockDurationRequest = async (body) =>
  (await apiClient.post(`${BAHAN_BAKU_BASE_PATH}/predictions/stock-duration/predict`, body)).data

const createBahanBakuRequest = async (body) =>
  (await apiClient.post(BAHAN_BAKU_BASE_PATH, body)).data

const updateBahanBakuRequest = async (bahanBakuId, body) =>
  (await apiClient.patch(`${BAHAN_BAKU_BASE_PATH}/${bahanBakuId}`, body)).data

const importBahanBakuExcelRequest = async (file) => {
  const formData = new FormData()
  formData.append('file', file)

  return (
    await apiClient.post(`${BAHAN_BAKU_BASE_PATH}/import`, formData, {
      headers: getHeaders({ withJson: false, body: formData }),
    })
  ).data
}

const deleteBahanBakuRequest = async (bahanBakuId) =>
  (
    await apiClient.delete(`${BAHAN_BAKU_BASE_PATH}/${bahanBakuId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createBahanBakuRequest,
  deleteBahanBakuRequest,
  getBahanBakuByIdRequest,
  getBahanBakuListRequest,
  getIngredientStockDurationMetricsRequest,
  importBahanBakuExcelRequest,
  predictIngredientStockDurationRequest,
  updateBahanBakuRequest,
}
