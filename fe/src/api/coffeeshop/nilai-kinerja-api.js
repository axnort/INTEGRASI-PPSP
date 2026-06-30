import apiClient, { getHeaders } from './api-client.js'

const NILAI_KINERJA_BASE_PATH = '/nilai-kinerja'
const JADWAL_COFFEESHOP_BASE_PATH = '/jadwal-coffeeshop'

const getNilaiKinerjaListRequest = async (params) =>
  (
    await apiClient.get(NILAI_KINERJA_BASE_PATH, {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getNilaiKinerjaByIdRequest = async (nilaiId) =>
  (
    await apiClient.get(`${NILAI_KINERJA_BASE_PATH}/${nilaiId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getNilaiKinerjaReferencesRequest = async () =>
  (
    await apiClient.get(`${NILAI_KINERJA_BASE_PATH}/references`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createNilaiKinerjaRequest = async (body) =>
  (await apiClient.post(NILAI_KINERJA_BASE_PATH, body)).data

const updateNilaiKinerjaRequest = async (nilaiId, body) =>
  (await apiClient.patch(`${NILAI_KINERJA_BASE_PATH}/${nilaiId}`, body)).data

const deleteNilaiKinerjaRequest = async (nilaiId) =>
  (
    await apiClient.delete(`${NILAI_KINERJA_BASE_PATH}/${nilaiId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const verifyNilaiKinerjaRequest = async (nilaiId, body) =>
  (await apiClient.patch(`${NILAI_KINERJA_BASE_PATH}/${nilaiId}/verifikasi`, body)).data

const requestJadwalCoffeeshop = async (params = {}) =>
  (
    await apiClient.get(JADWAL_COFFEESHOP_BASE_PATH, {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const requestJadwalSiswa = async (tanggal = '') =>
  requestJadwalCoffeeshop({
    tipe_jadwal: 'siswa',
    tanggal_mulai: String(tanggal ?? '').trim(),
    tanggal_selesai: String(tanggal ?? '').trim(),
  })

export {
  createNilaiKinerjaRequest,
  deleteNilaiKinerjaRequest,
  getNilaiKinerjaByIdRequest,
  getNilaiKinerjaListRequest,
  getNilaiKinerjaReferencesRequest,
  requestJadwalCoffeeshop,
  requestJadwalSiswa,
  updateNilaiKinerjaRequest,
  verifyNilaiKinerjaRequest,
}
