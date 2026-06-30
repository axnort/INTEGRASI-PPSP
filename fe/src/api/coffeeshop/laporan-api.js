import apiClient, { getHeaders } from './api-client.js'

const fetchArusKasRequest = async (params) =>
  (
    await apiClient.get('/laporan/arus-kas', {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const fetchLabaRugiRequest = async (params) =>
  (
    await apiClient.get('/laporan/laba-rugi', {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const fetchMenuPalingLarisRequest = async (params) =>
  (
    await apiClient.get('/laporan/menu-paling-laris', {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const fetchMenuKurangLakuRequest = async (params) =>
  (
    await apiClient.get('/laporan/menu-kurang-laku', {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const fetchPresensiSiswaRequest = async (params) =>
  (
    await apiClient.get('/laporan/presensi-siswa', {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

const fetchKinerjaSiswaRequest = async (params) =>
  (
    await apiClient.get('/laporan/kinerja-siswa', {
      params,
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  fetchArusKasRequest,
  fetchKinerjaSiswaRequest,
  fetchLabaRugiRequest,
  fetchMenuKurangLakuRequest,
  fetchMenuPalingLarisRequest,
  fetchPresensiSiswaRequest,
}
