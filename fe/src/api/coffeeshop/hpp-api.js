import apiClient, { getHeaders } from './api-client.js'
import { getMenuHppPath } from './api-routes.js'

const getMenuHppDetailRequest = async (menuId) =>
  (
    await apiClient.get(getMenuHppPath(menuId), {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  getMenuHppDetailRequest,
}
