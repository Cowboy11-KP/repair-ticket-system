import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTicket } from '../hooks/useTicket.js'
import { changeTicketStatus } from '../services/ticketService.js'
import { STATUS_LABELS } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

// Form doi trang thai: chi hien cac trang thai server cho phep chuyen toi
function StatusForm({ ticketId, allowedNext, onChanged }) {
  const [status, setStatus] = useState('')
  const [note, setNote] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await changeTicketStatus(ticketId, {
        status,
        note: note.trim() || undefined,
        isInternal,
      })
      setStatus('')
      setNote('')
      setIsInternal(false)
      onChanged()
    } catch (err) {
      if (err.status === 409) {
        setError('Không thể chuyển sang trạng thái này, dữ liệu có thể vừa thay đổi. Đang tải lại.')
        onChanged()
      } else if (err.status === 400) {
        setError('Ghi chú không hợp lệ (tối đa 1000 ký tự)')
      } else {
        setError('Không thể đổi trạng thái, vui lòng thử lại')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (allowedNext.length === 0) {
    return <p className="muted">Phiếu đã kết thúc, không thể đổi trạng thái.</p>
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <h3>Đổi trạng thái</h3>

      <label>
        Trạng thái mới
        <select value={status} onChange={(e) => setStatus(e.target.value)} required>
          <option value="">Chọn trạng thái</option>
          {allowedNext.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
          ))}
        </select>
      </label>

      <label>
        Ghi chú (không bắt buộc)
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
        />
      </label>

      <label className="inline">
        <input
          type="checkbox"
          checked={isInternal}
          onChange={(e) => setIsInternal(e.target.checked)}
        />
        Ghi chú nội bộ (khách không thấy)
      </label>

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={submitting || !status}>
        {submitting ? 'Đang lưu...' : 'Cập nhật'}
      </button>
    </form>
  )
}

export default function TicketDetailPage() {
  const { id } = useParams()
  const { data, loading, error, reload } = useTicket(id)

  if (loading && !data) return <p className="muted">Đang tải...</p>
  if (!data) {
    return (
      <div>
        <p className="error">{error || 'Không tải được phiếu'}</p>
        <Link to="/">← Danh sách phiếu</Link>
      </div>
    )
  }

  const { ticket, history, allowed_next: allowedNext } = data

  return (
    <div>
      <Link to="/">← Danh sách phiếu</Link>

      <div className="page-head">
        <h2>{ticket.code}</h2>
        <div className="head-actions">
          <span className="badge">{STATUS_LABELS[ticket.status] || ticket.status}</span>
          <Link to={`/tickets/${ticket.id}/print`} className="btn secondary">In phiếu</Link>
        </div>
      </div>

      <div className="card detail-grid">
        <div><span className="muted">Khách hàng</span><br />{ticket.customer_name}</div>
        <div><span className="muted">Số điện thoại</span><br />{ticket.customer_phone}</div>
        <div><span className="muted">Thiết bị</span><br />{ticket.device_type}</div>
        <div><span className="muted">Ngày nhận</span><br />{formatDateTime(ticket.created_at)}</div>
        <div className="full">
          <span className="muted">Mô tả lỗi</span>
          <br />
          {ticket.issue_description}
        </div>
      </div>

      <StatusForm ticketId={ticket.id} allowedNext={allowedNext} onChanged={reload} />

      <h3>Lịch sử</h3>
      <table>
        <thead>
          <tr>
            <th>Thời gian</th>
            <th>Thay đổi</th>
            <th>Ghi chú</th>
            <th>Người thực hiện</th>
          </tr>
        </thead>
        <tbody>
          {history.map((h) => (
            <tr key={h.id}>
              <td>{formatDateTime(h.changed_at)}</td>
              <td>
                {h.from_status ? `${STATUS_LABELS[h.from_status]} → ` : ''}
                {STATUS_LABELS[h.to_status] || h.to_status}
              </td>
              <td>
                {h.note}
                {h.is_internal ? <span className="badge internal">Nội bộ</span> : null}
              </td>
              <td>{h.changed_by}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}