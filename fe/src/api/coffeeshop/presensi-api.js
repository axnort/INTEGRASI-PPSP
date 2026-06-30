import apiClient, { getHeaders } from './api-client.js'

const PRESENSI_BASE_PATH = '/presensi'

const getPresensiListRequest = async (params) =>
  (
    await apiClient.get(PRESENSI_BASE_PATH, {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const generatePresensiQrRequest = async (body) =>
  (await apiClient.post(`${PRESENSI_BASE_PATH}/generate-qr`, body)).data

const getActivePresensiQrRequest = async (params) =>
  (
    await apiClient.get(`${PRESENSI_BASE_PATH}/active-qr`, {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const scanPresensiQrRequest = async (body) =>
  (await apiClient.post(`${PRESENSI_BASE_PATH}/scan`, body)).data

const verifyPresensiRequest = async (
  idJadwalCoffeeshop,
  idSiswaTetap,
  body,
) =>
  (
    await apiClient.patch(
      `${PRESENSI_BASE_PATH}/verifikasi/${idJadwalCoffeeshop}/${idSiswaTetap}`,
      body,
    )
  ).data

export {
  generatePresensiQrRequest,
  getActivePresensiQrRequest,
  getPresensiListRequest,
  scanPresensiQrRequest,
  verifyPresensiRequest,
}
