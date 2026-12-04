import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

// Chua dang nhap thi chuyen ve /login, dang nhap xong quay lai trang dang vao
export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="center">Đang tải...</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}