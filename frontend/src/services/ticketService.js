import { api } from './apiClient.js'

// Danh sach phieu, ho tro loc theo trang thai, tim kiem va phan trang
export function listTickets({ status, q, page, limit, assignee, due } = {}) {
  const params = new URLSearchParams()
  if (assignee) params.set('assignee', assignee)
  if (due) params.set('due', due)
  if (status) params.set('status', status)
  if (q && q.trim()) params.set('q', q.trim())
  if (page) params.set('page', page)
  if (limit) params.set('limit', limit)
  const qs = params.toString()
  return api(`/api/tickets${qs ? `?${qs}` : ''}`)
}

export const getTicket = (id) => api(`/api/tickets/${id}`)

export const createTicket = (payload) =>
  api('/api/tickets', { method: 'POST', body: payload })

export const changeTicketStatus = (id, { status, note, isInternal, from, payment, revision }) =>
  api(`/api/tickets/${id}/status`, {
    method: 'PATCH',
    body: { status, note, is_internal: isInternal, from, payment, revision },
  })
