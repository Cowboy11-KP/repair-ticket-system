import { api } from './apiClient.js'

// Khach tra cuu bang ma phieu va 4 so cuoi dien thoai (khong can dang nhap)
export const trackTicket = (code, phoneLast4) =>
  api('/api/track', { method: 'POST', body: { code, phone_last4: phoneLast4 } })