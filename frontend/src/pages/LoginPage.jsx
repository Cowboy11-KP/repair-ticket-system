import Portal from '../components/Portal.jsx'
import { LogIn } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

export default function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from?.pathname || '/'

  // Da dang nhap thi khong hien form nua
  if (user) return <Navigate to={from} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(username.trim(), password)
    } catch (err) {
      if (err.status === 401) setError('Sai tên đăng nhập hoặc mật khẩu')
      else if (err.status === 429) setError('Bạn thử quá nhiều lần, vui lòng thử lại sau ít phút')
      else setError('Không thể đăng nhập, vui lòng thử lại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Portal>
      <form className="card login-card" onSubmit={handleSubmit}>
        <h1>Đăng nhập</h1>
        <p className="muted">Dùng tài khoản nhân viên để quản lý phiếu sửa chữa.</p>

        <label>
          Tên đăng nhập
          <input
            name="username" spellCheck={false} value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </label>

        <label>
          Mật khẩu
          <input
            type="password" name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {error && <p role="alert" className="error">{error}</p>}

        <button type="submit" disabled={submitting}>
          <LogIn size={18} aria-hidden="true" />
          {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>

        <p className="muted portal-switch">
          Khách hàng? <Link to="/track">Tra cứu tiến độ sửa chữa</Link>
        </p>
      </form>
    </Portal>
  )
}
