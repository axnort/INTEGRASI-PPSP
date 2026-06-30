import apiClient, { getHeaders } from './api-client.js'
import { ROLE_COFFEESHOP_BASE_PATH } from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const getRoleListRequest = async (filters = {}) =>
  (
    await apiClient.get(ROLE_COFFEESHOP_BASE_PATH, {
      params: {
        paginate: toBooleanQueryValue(filters.paginate),
        per_page: filters.perPage,
        search: filters.search,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getRoleByIdRequest = async (roleId) =>
  (
    await apiClient.get(`${ROLE_COFFEESHOP_BASE_PATH}/${roleId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createRoleRequest = async (body) =>
  (await apiClient.post(ROLE_COFFEESHOP_BASE_PATH, body)).data

const updateRoleRequest = async (roleId, body) =>
  (await apiClient.patch(`${ROLE_COFFEESHOP_BASE_PATH}/${roleId}`, body)).data

const deleteRoleRequest = async (roleId) =>
  (
    await apiClient.delete(`${ROLE_COFFEESHOP_BASE_PATH}/${roleId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createRoleRequest,
  deleteRoleRequest,
  getRoleByIdRequest,
  getRoleListRequest,
  updateRoleRequest,
}
