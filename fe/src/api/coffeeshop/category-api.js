import apiClient, { getHeaders } from './api-client.js'

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || ''
const API_BASE_URL = rawBaseUrl.replace(/\/$/, '')

const uniqueEndpoints = (paths) => [...new Set(paths.filter(Boolean))]

const getCategoriesRequest = async () => {
  const endpoints = uniqueEndpoints([
    API_BASE_URL && `${API_BASE_URL}/categories`,
    '/api/categories',
    '/categories',
  ])

  for (const endpoint of endpoints) {
    try {
      return (
        await apiClient.get(endpoint, {
          baseURL: '',
          headers: getHeaders({ withJson: false }),
        })
      ).data
    } catch {
      continue
    }
  }

  return null
}

const createCategoryRequest = async (name) => {
  const endpoints = uniqueEndpoints([
    API_BASE_URL && `${API_BASE_URL}/categories`,
    '/api/categories',
    '/categories',
  ])

  for (const endpoint of endpoints) {
    try {
      await apiClient.post(endpoint, { name }, {
        baseURL: '',
      })
      return true
    } catch {
      continue
    }
  }

  return false
}

const deleteCategoryRequest = async (name) => {
  const encodedName = encodeURIComponent(name)
  const endpoints = uniqueEndpoints([
    API_BASE_URL && `${API_BASE_URL}/categories/${encodedName}`,
    `/api/categories/${encodedName}`,
    `/categories/${encodedName}`,
  ])

  for (const endpoint of endpoints) {
    try {
      await apiClient.delete(endpoint, {
        baseURL: '',
        headers: getHeaders({ withJson: false }),
      })
      return true
    } catch {
      continue
    }
  }

  return false
}

export {
  createCategoryRequest,
  deleteCategoryRequest,
  getCategoriesRequest,
}
