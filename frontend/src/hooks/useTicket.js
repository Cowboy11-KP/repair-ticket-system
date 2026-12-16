import { useCallback, useEffect, useState } from 'react'
import { getTicket } from '../services/ticketService.js'
import { useLocation } from 'react-router-dom'

// Lay chi tiet mot phieu. Goi reload() sau khi doi trang thai de tai lai du lieu.
export function useTicket(id) {
  const { key } = useLocation()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false

    getTicket(id)
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError('')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.status === 404 ? 'Không tìm thấy phiếu' : 'Không tải được phiếu')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, version, key])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  const stale = data && String(data.ticket.id) !== String(id)
  return { data: stale ? null : data, loading: loading || (stale && !error), error, reload }
}
