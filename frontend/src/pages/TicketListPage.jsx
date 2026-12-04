import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTickets } from '../hooks/useTickets.js'
import { STATUS_LABELS } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

export default function TicketListPage() {
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const { data, error } = useTickets({ status, q })

  return (
    <div>
      <div className="page-head">
        <h2>Danh sách phiếu</h2>
        <Link to="/tickets/new" className="btn">+ Tạo phiếu mới</Link>
      </div>

      <div className="filters">
        <input
          placeholder="Tìm theo mã phiếu hoặc tên khách"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Đang tải...</p>}

      {data && (
        <>
          <table>
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Khách hàng</th>
                <th>Thiết bị</th>
                <th>Trạng thái</th>
                <th>Ngày nhận</th>
              </tr>
            </thead>
            <tbody>
              {data.items.length === 0 && (
                <tr>
                  <td colSpan="5" className="muted">Chưa có phiếu nào</td>
                </tr>
              )}
              {data.items.map((t) => (
                <tr key={t.id}>
                  <td><Link to={`/tickets/${t.id}`}>{t.code}</Link></td>
                  <td>{t.customer_name}</td>
                  <td>{t.device_type}</td>
                  <td>{STATUS_LABELS[t.status] || t.status}</td>
                  <td>{formatDateTime(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Tổng: {data.total} phiếu</p>
        </>
      )}
    </div>
  )
}