import { api } from './apiClient.js'

export const getStats = () => api('/api/stats')