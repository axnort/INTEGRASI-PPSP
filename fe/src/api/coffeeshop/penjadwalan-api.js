import apiClient, { getHeaders } from './api-client.js'

const getJadwalCoffeeshopRequest = async (filters = {}) =>
  (
    await apiClient.get('/jadwal-coffeeshop', {
      params: filters,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getJadwalCoffeeshopReferenceDataRequest = async () =>
  (
    await apiClient.get('/jadwal-coffeeshop/references', {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createJadwalCoffeeshopSiswaRequest = async (body) =>
  (await apiClient.post('/jadwal-coffeeshop/siswa', body)).data

const updateJadwalCoffeeshopSiswaRequest = async (jadwalCoffeeshopId, body) =>
  (await apiClient.put(`/jadwal-coffeeshop/siswa/${jadwalCoffeeshopId}`, body)).data

const deleteJadwalCoffeeshopSiswaRequest = async (jadwalCoffeeshopId) =>
  (
    await apiClient.delete(`/jadwal-coffeeshop/siswa/${jadwalCoffeeshopId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createJadwalCoffeeshopGuruPendampingRequest = async (body) =>
  (await apiClient.post('/jadwal-coffeeshop/guru-pendamping', body)).data

const updateJadwalCoffeeshopGuruPendampingRequest = async (
  jadwalCoffeeshopId,
  body,
) =>
  (await apiClient.put(`/jadwal-coffeeshop/guru-pendamping/${jadwalCoffeeshopId}`, body)).data

const deleteJadwalCoffeeshopGuruPendampingRequest = async (jadwalCoffeeshopId) =>
  (
    await apiClient.delete(`/jadwal-coffeeshop/guru-pendamping/${jadwalCoffeeshopId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createJadwalCoffeeshopGuruPendampingRequest,
  createJadwalCoffeeshopSiswaRequest,
  deleteJadwalCoffeeshopGuruPendampingRequest,
  deleteJadwalCoffeeshopSiswaRequest,
  getJadwalCoffeeshopReferenceDataRequest,
  getJadwalCoffeeshopRequest,
  updateJadwalCoffeeshopGuruPendampingRequest,
  updateJadwalCoffeeshopSiswaRequest,
}
