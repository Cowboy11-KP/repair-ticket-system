import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { ROLE_LABELS } from '../constants.js'

export default function Layout() {
  const { user, logout } = useAuth()

  return (
    <>
      <header className="topbar">
        <nav className="topbar-left">
          <Link to="/" className="brand">RepairDesk</Link>
          {user.role === 'owner' && (
            <>
              <Link to="/stats">Thống kê</Link>
              <Link to="/users">Tài khoản</Link>
            </>
          )}
        </nav>
        <div className="topbar-right">
          <span>
            {user.username} ({ROLE_LABELS[user.role] || user.role})
          </span>
          <button onClick={logout}>Đăng xuất</button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  )
}