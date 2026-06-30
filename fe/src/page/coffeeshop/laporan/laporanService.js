import {
  fetchArusKasRequest,
  fetchKinerjaSiswaRequest,
  fetchLabaRugiRequest,
  fetchMenuKurangLakuRequest,
  fetchMenuPalingLarisRequest,
  fetchPresensiSiswaRequest,
} from '../../../api/coffeeshop/laporan-api.js'

const buildPeriodParams = ({ periodType = 'monthly', year, month, week, semester } = {}) => {
  const params = {}

  if (periodType === 'weekly') {
    params.period_type = 'weekly'

    if (year && month && week) {
      const firstDay = new Date(year, month - 1, 1)
      const dayOfWeek = firstDay.getDay()
      const mondayOffset = dayOfWeek === 0 ? 1 : dayOfWeek === 1 ? 0 : 8 - dayOfWeek
      const weekStart = new Date(year, month - 1, 1 + mondayOffset + (Number(week) - 1) * 7)
      const yyyy = weekStart.getFullYear()
      const mm = String(weekStart.getMonth() + 1).padStart(2, '0')
      const dd = String(weekStart.getDate()).padStart(2, '0')
      params.date = `${yyyy}-${mm}-${dd}`
    }

    return params
  }

  if (periodType === 'semester') {
    params.period_type = 'semester'
    if (year) params.year = year
    if (semester) params.semester = semester
    return params
  }

  params.period_type = 'monthly'
  if (year && month) {
    params.date = `${year}-${String(month).padStart(2, '0')}-15`
  }

  return params
}

const unwrapData = (res) => res?.data ?? res

export const fetchArusKas = async (filters = {}) => {
  const params = buildPeriodParams(filters)
  if (filters.limit) params.limit = filters.limit
  return unwrapData(await fetchArusKasRequest(params))
}

export const fetchLabaRugi = async (filters = {}) => {
  const params = buildPeriodParams(filters)
  return unwrapData(await fetchLabaRugiRequest(params))
}

export const fetchMenuPalingLaris = async (filters = {}) => {
  const params = buildPeriodParams(filters)
  if (filters.limit) params.limit = filters.limit
  return unwrapData(await fetchMenuPalingLarisRequest(params))
}

export const fetchMenuKurangLaku = async (filters = {}) => {
  const params = buildPeriodParams(filters)
  if (filters.limit) params.limit = filters.limit
  return unwrapData(await fetchMenuKurangLakuRequest(params))
}

export const fetchPresensiSiswa = async (filters = {}) => {
  const params = buildPeriodParams(filters)
  if (filters.id_siswa_tetap) params.id_siswa_tetap = filters.id_siswa_tetap
  if (filters.status_presensi) params.status_presensi = filters.status_presensi
  return unwrapData(await fetchPresensiSiswaRequest(params))
}

export const fetchKinerjaSiswa = async (filters = {}) => {
  const params = buildPeriodParams(filters)
  if (filters.id_siswa_tetap) params.id_siswa_tetap = filters.id_siswa_tetap
  return unwrapData(await fetchKinerjaSiswaRequest(params))
}

export { buildPeriodParams }
