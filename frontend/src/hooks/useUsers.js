import { useCallback, useEffect, useState } from 'react'
import { listUsers } from '../services/userService.js'

// Lay danh sach tai khoan. Goi reload() sau khi tao, khoa hoac doi mat khau.
export function useUsers() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false

    listUsers()
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError('')
      })
      .catch(() => {
        if (!cancelled) setError('Không tải được danh sách tài khoản')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { data, loading, error, reload }
}