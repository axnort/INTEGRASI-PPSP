import apiClient, { getHeaders } from './api-client.js'
import {
  getMenuHppPath,
  MENU_BASE_PATH,
  MENU_IMPORT_PATH,
} from './api-routes.js'

const getMenuListRequest = async (path) =>
  (
    await apiClient.get(path, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getMenuByIdRequest = async (menuId) =>
  (
    await apiClient.get(`${MENU_BASE_PATH}/${menuId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getMenuHppRequest = async (menuId) =>
  (
    await apiClient.get(getMenuHppPath(menuId), {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createMenuRequest = async (body) =>
  (await apiClient.post(MENU_BASE_PATH, body)).data

const updateMenuRequest = async (menuId, body) =>
  (await apiClient.put(`${MENU_BASE_PATH}/${menuId}`, body)).data

const importMenusExcelRequest = async (file) => {
  const formData = new FormData()
  formData.append('file', file)

  return (
    await apiClient.post(MENU_IMPORT_PATH, formData, {
      headers: getHeaders({ withJson: false, body: formData }),
    })
  ).data
}

const deleteMenuRequest = async (menuId) =>
  (
    await apiClient.delete(`${MENU_BASE_PATH}/${menuId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

export {
  createMenuRequest,
  deleteMenuRequest,
  getMenuByIdRequest,
  getMenuHppRequest,
  getMenuListRequest,
  importMenusExcelRequest,
  updateMenuRequest,
}
