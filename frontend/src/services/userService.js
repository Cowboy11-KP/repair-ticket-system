import { api } from './apiClient.js'

export const listUsers = () => api('/api/users')

export const createUser = ({ username, password }) =>
  api('/api/users', { method: 'POST', body: { username, password } })

// Khoa, mo khoa hoac dat lai mat khau (truyen isActive va/hoac password)
export const updateUser = (id, { isActive, password }) =>
  api(`/api/users/${id}`, {
    method: 'PATCH',
    body: { is_active: isActive, password },
  })