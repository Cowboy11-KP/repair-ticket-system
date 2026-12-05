import { useEffect, useState } from 'react'
import { getStats } from '../services/statsService.js'

// Lay so lieu thong ke (chi chu tiem moi goi duoc)
export function useStats() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    getStats()
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError('')
      })
      .catch(() => {
        if (!cancelled) setError('Không tải được số liệu thống kê')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { data, loading, error }
}