import { api } from './apiClient.js'

export const getMe = () => api('/api/me')

export const login = (username, password) =>
  api('/api/login', { method: 'POST', body: { username, password } })

export const logout = () => api('/api/logout', { method: 'POST' })