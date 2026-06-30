import apiClient, { getHeaders } from './api-client.js'
import {
  RESEP_BASE_PATH,
  RESEP_IMPORT_PATH,
} from './api-routes.js'
import { toBooleanQueryValue } from './query-utils.js'

const getRecipeListRequest = async (filters = {}) =>
  (
    await apiClient.get(RESEP_BASE_PATH, {
      params: {
        search: filters.search,
        menu_id: filters.menuId,
        bahan_baku_id: filters.bahanBakuId,
        paginate: toBooleanQueryValue(filters.paginate),
        per_page: filters.perPage,
      },
      headers: getHeaders({ withJson: false }),
    })
  ).data

const getRecipeByIdRequest = async (recipeId) =>
  (
    await apiClient.get(`${RESEP_BASE_PATH}/${recipeId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const createRecipeRequest = async (body) =>
  (await apiClient.post(RESEP_BASE_PATH, body)).data

const updateRecipeRequest = async (recipeId, body) =>
  (await apiClient.patch(`${RESEP_BASE_PATH}/${recipeId}`, body)).data

const deleteRecipeRequest = async (recipeId) =>
  (
    await apiClient.delete(`${RESEP_BASE_PATH}/${recipeId}`, {
      headers: getHeaders({ withJson: false }),
    })
  ).data

const importRecipesExcelRequest = async (file) => {
  const formData = new FormData()
  formData.append('file', file)

  return (
    await apiClient.post(RESEP_IMPORT_PATH, formData, {
      headers: getHeaders({ withJson: false, body: formData }),
    })
  ).data
}

export {
  createRecipeRequest,
  deleteRecipeRequest,
  getRecipeByIdRequest,
  getRecipeListRequest,
  importRecipesExcelRequest,
  updateRecipeRequest,
}
