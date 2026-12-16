import { useAuth } from '../hooks/useAuth.js'
import { api } from '../services/apiClient.js'
import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { useUsers } from '../hooks/useUsers.js'
import { createUser, updateUser } from '../services/userService.js'
import { ROLE_LABELS } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

function CreateUserForm({ onCreated }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await createUser({ username: username.trim(), password })
      setUsername('')
      setPassword('')
      onCreated()
    } catch (err) {
      if (err.status === 409) setError('Tên đăng nhập đã tồn tại')
      else if (err.status === 400) {
        setError('Tên đăng nhập 3–50 ký tự (chữ, số, _ . -), mật khẩu 10–72 ký tự')
      } else setError('Không thể tạo tài khoản, vui lòng thử lại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <h2><UserPlus aria-hidden="true" />Thêm nhân viên</h2>

      <label>
        Tên đăng nhập
        <input
          name="username" spellCheck={false} value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={50}
          autoComplete="off"
          required
        />
      </label>

      <label>
        Mật khẩu (ít nhất 10 ký tự)
        <input
          type="password" name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={10}
          autoComplete="new-password"
          required
        />
      </label>

      {error && <p role="alert" className="error">{error}</p>}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Đang tạo…' : 'Thêm nhân viên'}
      </button>
    </form>
  )
}

function UserRow({ user, onChanged }) {
  const [resetting, setResetting] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isStaff = user.role === 'staff'

  // Chay mot thao tac, bao loi neu that bai, tai lai danh sach neu thanh cong
  async function run(action) {
    setError('')
    setBusy(true)
    try {
      await action()
      onChanged()
      return true
    } catch (err) {
      setError(err.status === 400 ? 'Mật khẩu cần 10–72 ký tự' : 'Thao tác không thành công')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive() {
    if (user.is_active && !window.confirm(`Khóa tài khoản ${user.username}?`)) return
    await run(() => updateUser(user.id, { isActive: !user.is_active }))
  }

  async function handleReset(e) {
    e.preventDefault()
    const ok = await run(() => updateUser(user.id, { password }))
    if (ok) {
      setPassword('')
      setResetting(false)
    }
  }

  return (
    <tr>
      <td data-label="Tên đăng nhập">{user.username}</td>
      <td data-label="Vai trò">{ROLE_LABELS[user.role] || user.role}</td>
      <td data-label="Trạng thái">
        <span className="state" data-active={Boolean(user.is_active)}>{user.is_active ? 'Hoạt động' : 'Đã khóa'}</span>
      </td>
      <td data-label="Ngày tạo">{formatDateTime(user.created_at)}</td>
      <td className="user-actions">
        {!isStaff && <span className="muted">Quản lý bằng script</span>}

        {isStaff && (
          <div className="row-actions">
            <button className="secondary" onClick={toggleActive} disabled={busy}>
              {user.is_active ? 'Khóa' : 'Mở khóa'}
            </button>
            <button
              className="secondary"
              onClick={() => setResetting((v) => !v)}
              disabled={busy}
            >
              Đặt lại mật khẩu
            </button>
          </div>
        )}

        {resetting && (
          <form className="inline-form" onSubmit={handleReset}>
            <input
              type="password" name="password"
              aria-label="Mật khẩu mới" placeholder="Mật khẩu mới…"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={10}
              autoComplete="new-password"
              required
            />
            <button type="submit" disabled={busy}>Lưu</button>
          </form>
        )}

        {error && <p role="alert" className="error">{error}</p>}
      </td>
    </tr>
  )
}

function OwnerPassword() {
  const { logout } = useAuth()
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function save(event) {
    event.preventDefault()
    const { current, password, confirm } = Object.fromEntries(new FormData(event.currentTarget))
    if (password !== confirm) return setError('Hai lần nhập mật khẩu mới chưa khớp')
    setError('')
    setBusy(true)
    try {
      await api('/api/users/me/password', { method: 'PATCH', body: { current, password } })
      await logout()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return <details className="card owner-password">
    <summary>Đổi mật khẩu của tôi</summary>
    <p>Đổi mật khẩu sẽ đăng xuất tài khoản này trên mọi thiết bị.</p>
    <form onSubmit={save}>
      <label>Mật khẩu hiện tại<input required type="password" autoComplete="current-password" name="current" /></label>
      <label>Mật khẩu mới (ít nhất 10 ký tự)<input required minLength={10} type="password" autoComplete="new-password" name="password" /></label>
      <label>Nhập lại mật khẩu mới<input required type="password" autoComplete="new-password" name="confirm" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>Đổi mật khẩu và đăng xuất</button>
    </form>
  </details>
}

export default function UsersPage() {
  const { data, loading, error, reload } = useUsers()

  return (
    <div className="users">
      <h1>Quản lý tài khoản</h1>

      <OwnerPassword />
      <CreateUserForm onCreated={reload} />

      {error && <p role="alert" className="error">{error}</p>}
      {loading && !data && <p className="muted">Đang tải…</p>}

      {data && (
        <table className="records" aria-label="Tài khoản">
          <thead>
            <tr>
              <th>Tên đăng nhập</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Ngày tạo</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <UserRow key={u.id} user={u} onChanged={reload} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
