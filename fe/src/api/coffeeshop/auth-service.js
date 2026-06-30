import {
  changePasswordRequest,
  exchangeTokenRequest,
  loginRequest,
  logoutRequest,
  meRequest,
  requestForgotPasswordRequest,
  resetForgotPasswordRequest,
} from './auth-api.js'

const changePassword = (options) => changePasswordRequest(options)
const exchangeToken = (sdmToken) => exchangeTokenRequest(sdmToken)
const login = (payload) => loginRequest(payload)
const logout = (token) => logoutRequest(token)
const me = (token) => meRequest(token)
const requestForgotPassword = (payload) => requestForgotPasswordRequest(payload)
const resetForgotPassword = (payload) => resetForgotPasswordRequest(payload)

export {
  changePassword,
  exchangeToken,
  login,
  logout,
  me,
  requestForgotPassword,
  resetForgotPassword,
}
