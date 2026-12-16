import Workshop from '../components/Workshop.jsx'
import { WorkMeta } from '../components/WorkFields.jsx'
import { useState } from 'react'
import { History, Printer, ClipboardList, RefreshCw } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink.jsx'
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
    if (status === 'cancelled' && !window.confirm('Xác nhận hủy phiếu?')) return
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
      <h2><RefreshCw aria-hidden="true" />Đổi trạng thái</h2>

      <label>
        Trạng thái mới
        <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} required>
          <option value="">Chọn trạng thái</option>
          {allowedNext.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
          ))}
        </select>
      </label>

      <label>
        Ghi chú (không bắt buộc)
        <textarea
          name="note" rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
        />
      </label>

      <label className="inline">
        <input
          type="checkbox" name="internal"
          checked={isInternal}
          onChange={(e) => setIsInternal(e.target.checked)}
        />
        Ghi chú nội bộ (khách không thấy)
      </label>

      {error && <p role="alert" className="error">{error}</p>}

      <button type="submit" disabled={submitting || !status}>
        {submitting ? 'Đang lưu…' : 'Cập nhật'}
      </button>
    </form>
  )
}

export default function TicketDetailPage() {
  const { state } = useLocation()
  const { id } = useParams()
  const { data, loading, error, reload } = useTicket(id)

  if (loading && !data) return <p className="muted">Đang tải…</p>
  if (!data) {
    return (
      <div>
        <p role="alert" className="error">{error || 'Không tải được phiếu'}</p>
        <BackLink />
      </div>
    )
  }

  const { ticket, history, allowed_next: allowedNext } = data

  return (
    <div>
      <BackLink />

      <div className="page-head">
        <h1 translate="no">{ticket.code}</h1>
        <div className="head-actions">
          <span className="state" data-status={ticket.status}>{STATUS_LABELS[ticket.status] || ticket.status}</span>
          <Link state={state} className="btn secondary" to={'/tickets/' + ticket.id + '/print?label=1'}>In tem QR</Link>
          <Link state={state} to={`/tickets/${ticket.id}/print`} className="btn secondary"><Printer aria-hidden="true" />In phiếu</Link>
        </div>
      </div>

      <div className="split-detail">
        <div className="card detail-grid">
          <h2><ClipboardList aria-hidden="true" />Thông tin tiếp nhận</h2>
          <div><span className="muted">Khách hàng</span><br />{ticket.customer_name}</div>
          <div><span className="muted">Số điện thoại</span><br />{ticket.customer_phone}</div>
          <div><span className="muted">Thiết bị</span><br />{[ticket.device_type,ticket.brand,ticket.model,ticket.color,ticket.serial_no].filter(Boolean).join(' · ')}</div>
          <div><span className="muted">Ngày nhận</span><br />{formatDateTime(ticket.created_at)}</div>
          <div>Phụ kiện · {ticket.accessories || '—'}</div>
          <div>Ngoại quan · {ticket.condition_text || '—'}</div>
          <div className="full"><WorkMeta ticket={ticket} /></div>
          <div className="full">
            <span className="muted">Mô tả lỗi</span>
            <br />
            {ticket.issue_description}
          </div>
        </div>

        <div>
          {ticket.status === 'checking' && <p>Lập báo giá bên dưới để chuyển sang chờ duyệt.</p>}
          {ticket.status === 'awaiting_approval' ? <p>Ghi nhận quyết định của khách trong mục báo giá bên dưới.</p>
            : <StatusForm key={ticket.status} ticketId={ticket.id} allowedNext={allowedNext} onChanged={reload} />}
        </div>

      </div>
      {error && <p role="alert">{error}</p>}
      <Workshop key={ticket.id} ticket={ticket} quotes={data.quotes} usage={data.usage} reload={reload} />
      <h2><History aria-hidden="true" />Lịch sử sửa chữa</h2>
      <table className="records" aria-label="Lịch sử phiếu">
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
              <td data-label="Thời gian">{formatDateTime(h.changed_at)}</td>
              <td data-label="Thay đổi">
                {h.kind !== 'status' ? ({note:'Ghi chú',plan:'Phân công',quote:'Báo giá'})[h.kind] : <>
                {h.from_status ? `${STATUS_LABELS[h.from_status]} → ` : ''}
                {STATUS_LABELS[h.to_status] || h.to_status}</>}
              </td>
              <td data-label="Ghi chú">
                {h.note}
                {!!h.has_photo && <a href={'/api/tickets/' + ticket.id + '/photos/' + h.id} target="_blank" rel="noreferrer">
                  <img className="work-photo" loading="lazy" alt="Ảnh thiết bị" src={'/api/tickets/' + ticket.id + '/photos/' + h.id} />
                </a>}
                {h.is_internal ? <span className="badge internal">Nội bộ</span> : null}
              </td>
              <td data-label="Người thực hiện">{h.changed_by}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
