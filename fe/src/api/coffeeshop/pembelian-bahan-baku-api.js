import apiClient, { getHeaders } from './api-client.js'
import { PEMBELIAN_BAHAN_BAKU_BASE_PATH } from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const buildPembelianBahanBakuDetailPath = (pembelianId) =>
  `${PEMBELIAN_BAHAN_BAKU_BASE_PATH}/${pembelianId}/detail`

const PEMBELIAN_BAHAN_BAKU_PENYESUAIAN_STOK_PATH =
  `${PEMBELIAN_BAHAN_BAKU_BASE_PATH}/penyesuaian-stok`

const getPembelianBahanBakuListRequest = async (params = {}) =>
  (
    await apiClient.get(PEMBELIAN_BAHAN_BAKU_BASE_PATH, {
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
        ID_BAHAN_BAKU: params.ID_BAHAN_BAKU,
        id_bahan_baku: params.idBahanBaku ?? params.id_bahan_baku,
        bahan_baku_id: params.bahanBakuId ?? params.bahan_baku_id,
        ID_JADWAL_COFFEESHOP: params.ID_JADWAL_COFFEESHOP,
        id_jadwal_coffeeshop: params.idJadwalCoffeeshop ?? params.id_jadwal_coffeeshop,
        jadwal_id: params.jadwalId ?? params.jadwal_id,
        sort_by: params.sortBy,
        sort_direction: params.sortDirection,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getPembelianBahanBakuByIdRequest = async (pembelianId) =>
  (
    await apiClient.get(`${PEMBELIAN_BAHAN_BAKU_BASE_PATH}/${pembelianId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createPembelianBahanBakuRequest = async (body) =>
  (await apiClient.post(PEMBELIAN_BAHAN_BAKU_BASE_PATH, body)).data

const updatePembelianBahanBakuRequest = async (pembelianId, body) =>
  (await apiClient.patch(`${PEMBELIAN_BAHAN_BAKU_BASE_PATH}/${pembelianId}`, body)).data

const deletePembelianBahanBakuRequest = async (pembelianId) =>
  (
    await apiClient.delete(`${PEMBELIAN_BAHAN_BAKU_BASE_PATH}/${pembelianId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const storePembelianBahanBakuDetailRequest = async (pembelianId, body) =>
  (await apiClient.post(buildPembelianBahanBakuDetailPath(pembelianId), body)).data

const updatePembelianBahanBakuDetailRequest = async (
  pembelianId,
  detailId,
  body,
) =>
  (await apiClient.patch(`${buildPembelianBahanBakuDetailPath(pembelianId)}/${detailId}`, body)).data

const deletePembelianBahanBakuDetailRequest = async (pembelianId, detailId) =>
  (
    await apiClient.delete(`${buildPembelianBahanBakuDetailPath(pembelianId)}/${detailId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const adjustPembelianBahanBakuStockRequest = async (body) =>
  (await apiClient.post(PEMBELIAN_BAHAN_BAKU_PENYESUAIAN_STOK_PATH, body)).data

export {
  adjustPembelianBahanBakuStockRequest,
  buildPembelianBahanBakuDetailPath,
  createPembelianBahanBakuRequest,
  deletePembelianBahanBakuDetailRequest,
  deletePembelianBahanBakuRequest,
  getPembelianBahanBakuByIdRequest,
  getPembelianBahanBakuListRequest,
  storePembelianBahanBakuDetailRequest,
  updatePembelianBahanBakuDetailRequest,
  updatePembelianBahanBakuRequest,
}
