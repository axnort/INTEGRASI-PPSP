import apiClient, { getHeaders } from './api-client.js'

const loginRequest = async (payload) =>
  (await apiClient.post('/login', payload)).data

const meRequest = async (token) =>
  (
    await apiClient.get('/me', {
      headers: getHeaders({ token, withJson: false }),
    })
  ).data

const logoutRequest = async (token) =>
  (
    await apiClient.post(
      '/logout',
      undefined,
      { headers: getHeaders({ token, withJson: false }) },
    )
  ).data

const changePasswordRequest = async ({ token, body } = {}) =>
  (
    await apiClient.post('/change-password', body, {
      headers: getHeaders({ token }),
    })
  ).data

const requestForgotPasswordRequest = async (payload) =>
  (await apiClient.post('/forgot-password/request', payload)).data

const resetForgotPasswordRequest = async (payload) =>
  (await apiClient.post('/forgot-password/reset', payload)).data

/**
 * Tukar token SDM utama dengan token Coffeeshop.
 * sdmToken adalah Bearer token dari sistem utama (localStorage key: 'token').
 */
const exchangeTokenRequest = async (sdmToken) =>
  (
    await apiClient.post(
      '/auth/exchange',
      undefined,
      { headers: getHeaders({ token: sdmToken, withJson: false }) },
    )
  ).data

export {
  changePasswordRequest,
  exchangeTokenRequest,
  loginRequest,
  logoutRequest,
  meRequest,
  requestForgotPasswordRequest,
  resetForgotPasswordRequest,
}
