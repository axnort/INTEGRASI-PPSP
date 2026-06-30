import apiClient, { getHeaders } from './api-client.js'

const normalizeDateTimeParam = (value) => {
  if (!value) return ''
  const normalized = String(value).replace('T', ' ')
  return normalized.length === 16 ? `${normalized}:00` : normalized
}

const normalizeDateFilters = (dateFilters = {}) =>
  Object.entries(dateFilters).reduce((params, [key, value]) => {
    if (value) {
      params[key] = normalizeDateTimeParam(value)
    }

    return params
  }, {})

const unwrapIndexedResponse = (payload) => {
  const data = payload?.data

  if (Array.isArray(data)) {
    return {
      rows: Array.isArray(data[0]) ? data[0] : [],
      meta: data[1] ?? null,
    }
  }

  return {
    rows: Array.isArray(data?.data) ? data.data : [],
    meta: data?.meta ?? null,
  }
}

const getAccessLogsRequest = async ({
  username,
  page = 1,
  paginate = true,
  perPage = 10,
  filter = '',
  dateFilters = {},
  sortConfig = {},
} = {}) =>
  (
    await apiClient.get('/access-logs', {
      params: {
        ...normalizeDateFilters(dateFilters),
        filter,
        page,
        username,
        paginate: paginate ? 1 : 0,
        per_page: perPage,
        perPage,
        sort_by: sortConfig?.key,
        sort_dir: sortConfig?.direction,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getActivityLogsRequest = async ({
  username,
  page = 1,
  paginate = true,
  perPage = 10,
  filter = '',
  dateFilters = {},
} = {}) =>
  (
    await apiClient.get('/activity-logs', {
      params: {
        ...normalizeDateFilters(dateFilters),
        filter,
        page,
        username,
        paginate: paginate ? 1 : 0,
        per_page: perPage,
        perPage,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getAccessLogDetailRequest = async (accessLogId, {
  page = 1,
  perPage = 10,
  filter = '',
  dateFilters = {},
} = {}) =>
  (
    await apiClient.get(`/access-logs/${accessLogId}`, {
      params: {
        ...normalizeDateFilters(dateFilters),
        filter,
        page,
        per_page: perPage,
        perPage,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getActivityLogDetailRequest = async (activityLogId) =>
  (
    await apiClient.get(`/activity-logs/${activityLogId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  getAccessLogDetailRequest,
  getAccessLogsRequest,
  getActivityLogDetailRequest,
  getActivityLogsRequest,
  unwrapIndexedResponse,
}
