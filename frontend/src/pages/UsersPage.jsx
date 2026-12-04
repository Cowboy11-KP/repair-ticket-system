import { useState } from 'react'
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
      <h3>Thêm nhân viên</h3>

      <label>
        Tên đăng nhập
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={50}
          autoComplete="off"
          required
        />
      </label>

      <label>
        Mật khẩu (ít nhất 10 ký tự)
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={10}
          autoComplete="new-password"
          required
        />
      </label>

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Đang tạo...' : 'Thêm nhân viên'}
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
      <td>{user.username}</td>
      <td>{ROLE_LABELS[user.role] || user.role}</td>
      <td>{user.is_active ? 'Hoạt động' : 'Đã khóa'}</td>
      <td>{formatDateTime(user.created_at)}</td>
      <td>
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
              type="password"
              placeholder="Mật khẩu mới"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={10}
              autoComplete="new-password"
              required
            />
            <button type="submit" disabled={busy}>Lưu</button>
          </form>
        )}

        {error && <p className="error">{error}</p>}
      </td>
    </tr>
  )
}

export default function UsersPage() {
  const { data, loading, error, reload } = useUsers()

  return (
    <div>
      <h2>Quản lý tài khoản</h2>

      <CreateUserForm onCreated={reload} />

      {error && <p className="error">{error}</p>}
      {loading && !data && <p className="muted">Đang tải...</p>}

      {data && (
        <table>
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