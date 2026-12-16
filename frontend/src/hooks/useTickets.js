import { useEffect, useState } from 'react'
import { listTickets } from '../services/ticketService.js'

// Lay danh sach phieu theo bo loc. Cho 300ms sau lan thay doi cuoi moi goi API,
// va bo qua ket qua cu neu bo loc da doi (tranh ket qua cu de len ket qua moi).
export function useTickets({ status = '', q = '', page = 1, assignee, overdue } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(() => {
      setLoading(true)
      listTickets({ status, q, page, assignee, overdue })
        .then((result) => {
          if (cancelled) return
          setData(result)
          setError('')
        })
        .catch(() => {
          if (!cancelled) setError('Không tải được danh sách phiếu')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 300)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [status, q, page, assignee, overdue])

  return { data, loading, error }
}