import Workshop from '../components/Workshop.jsx'
import { WorkMeta } from '../components/WorkFields.jsx'
import { useRef, useState } from 'react'
import { History, Printer, ClipboardList, RefreshCw } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink.jsx'
import { useTicket } from '../hooks/useTicket.js'
import { changeTicketStatus } from '../services/ticketService.js'
import { STATUS_LABELS } from '../constants.js'
import { dong, formatDateTime } from '../utils/format.js'

// Form doi trang thai: chi hien cac trang thai server cho phep chuyen toi
function StatusForm({ ticket, quote, allowedNext, onChanged }) {
  const dialog = useRef(null)
  const bill = quote || ticket.estimate
  const priced = bill && (!quote || ['approved','pending'].includes(quote.decision))
  const due = priced ? bill.total - ticket.deposit : 0
  const [method, setMethod] = useState('cash')
  const [split, setSplit] = useState('')
  const cash = method === 'cash' ? due : method === 'mixed' ? Number(split) : 0
  const [note, setNote] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function save(status) {
    if (submitting) return
    if (ticket.status === 'delivered' && !window.confirm('Mở lại phiếu sẽ loại lần giao này khỏi doanh thu. Hệ thống không tự hoàn tiền. Tiếp tục?')) return
    if (status === 'cancelled' && !window.confirm('Xác nhận hủy phiếu? Tiền cọc nếu có cần hoàn riêng.')) return
    setError('')
    setSubmitting(true)
    try {
      await changeTicketStatus(ticket.id, {
        status,
        from: ticket.status,
        revision: ticket.revision,
        payment: status === 'delivered' ? {
          confirmed: true, total: bill.total, deposit: ticket.deposit,
          quote_id: quote?.id ?? null, cash, transfer: due - cash,
        } : undefined,
        note: note.trim() || undefined,
        isInternal,
      })
      setNote('')
      setIsInternal(false)
      onChanged()
    } catch (err) {
      if (err.status === 409) {
        setError('Không thể chuyển sang trạng thái này, dữ liệu có thể vừa thay đổi. Đang tải lại.')
        onChanged()
      } else if (err.status === 400) {
        setError(err.message)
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
    <section className="card form-card">
      <h2><RefreshCw aria-hidden="true" />Đổi trạng thái</h2>

      {ticket.status === 'delivered' && <p>Chủ tiệm · Chọn trạng thái để mở lại phiếu.</p>}
      <div className="stage-actions">
        {allowedNext.map(s => <button key={s} type="button" disabled={submitting || (s === 'delivered' && !priced)}
          className={s === 'delivered' ? '' : 'secondary'}
          onClick={() => s === 'delivered' ? dialog.current.showModal() : save(s)}>
          {STATUS_LABELS[s]}
        </button>)}
      </div>
      {!priced && <p className="muted">Cần có giá trước khi giao. Nếu miễn phí, nhập hạng mục 0 đ.</p>}
      {priced && <dialog className="checkout" ref={dialog} aria-labelledby="checkout-title">
        <form onSubmit={e => { e.preventDefault(); dialog.current.close(); save('delivered') }}>
          <h2 id="checkout-title">Xác nhận giao máy và thanh toán</h2>
          <div>Tổng chi phí <strong>{dong(bill.total)}</strong></div>
          <div>Đã đặt cọc <strong>{dong(ticket.deposit)}</strong></div>
          <div className="due">{ticket.previous_payment ? 'Phần ngoài cọc' : 'Cần thu thêm'} <strong>{dong(due)}</strong></div>
          {ticket.previous_payment && <p role="alert">Lần giao trước đã ghi nhận {dong(ticket.previous_payment.total)}.
            Đối chiếu tiền thực nhận, tránh thu lại. Nhập tổng tiền ngoài cọc của cả phiếu.</p>}
          {quote?.decision === 'pending' && <p>Thao tác này cũng xác nhận khách đồng ý báo giá #{quote.id} tại quầy.</p>}
          {!quote && <p>Xác nhận khách đồng ý dùng giá dự kiến làm giá cuối cùng.</p>}
          {due > 0 && <label>Phương thức thanh toán
            <select name="method" value={method} onChange={e => setMethod(e.target.value)}>
              <option value="cash">Tiền mặt</option>
              <option value="transfer">Chuyển khoản</option>
              {due > 1 && <option value="mixed">Kết hợp</option>}
            </select>
          </label>}
          {method === 'mixed' && <>
            <label>Tiền mặt (đ)<input name="cash" type="number" min="1" max={due-1} required value={split}
              onChange={e => setSplit(e.target.value)} /></label>
            <div>Chuyển khoản <strong>{dong(due-cash)}</strong></div>
          </>}
          <button type="button" className="secondary" onClick={() => dialog.current.close()}>Quay lại</button>
          <button disabled={submitting}>Xác nhận đã thu đủ và giao máy</button>
        </form>
      </dialog>}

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

    </section>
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
          {ticket.payment && <div className="card">
            <h2>Đã thanh toán · {dong(ticket.payment.total)}</h2>
            <p>Cọc {dong(ticket.payment.deposit)} · Tiền mặt {dong(ticket.payment.cash)} · Chuyển khoản {dong(ticket.payment.transfer)}</p>
            <small>{ticket.payment.username} · {formatDateTime(ticket.payment.changed_at)}</small>
          </div>}
          <StatusForm key={ticket.status + '-' + ticket.revision} ticket={ticket} quote={data.quotes[0]} allowedNext={allowedNext} onChanged={reload} />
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
                {h.total != null && <div>Đã thu {dong(h.total)} · Cọc {dong(h.deposit)} · Tiền mặt {dong(h.cash)} · Chuyển khoản {dong(h.transfer)}</div>}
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
