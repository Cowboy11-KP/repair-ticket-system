import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

// Chi chu tiem moi vao duoc. Day chi la tien loi cho giao dien,
// viec chan that su nam o server (requireRole('owner')).
export default function OwnerRoute() {
  const { user } = useAuth()
  return user.role === 'owner' ? <Outlet /> : <Navigate to="/" replace />
}