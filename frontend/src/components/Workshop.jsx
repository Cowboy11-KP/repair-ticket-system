import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../services/apiClient.js'
import { formatDateTime } from '../utils/format.js'
import { PhotoField, PlanFields } from './WorkFields.jsx'
import { readPhoto } from '../utils/readPhoto.js'

const money = value => Number(value).toLocaleString('vi-VN') + ' đ'
const decisions = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối', superseded: 'Đã thay thế' }

function Action({ ticket, reload, path, payload, children, title, reset }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setError('')
    try {
      const body = await payload(new FormData(form), e.nativeEvent.submitter?.value)
      if (!body) return
      await api('/api/tickets/' + ticket.id + '/' + path, {
        method: path === 'plan' ? 'PATCH' : 'POST', body,
      })
      if (reset) form.reset()
      reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return <form onSubmit={submit}>
    <fieldset disabled={busy}>
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      {title && <button type="submit">{title}</button>}
    </fieldset>
  </form>
}

export function QuoteSummary({ quote }) {
  return <section className="quote">
    <h3>Báo giá #{quote.id} · {decisions[quote.decision]}</h3>
    <small>{formatDateTime(quote.created_at)}</small>
    {quote.items.map((line,i) => <p key={i}>{line.label} · {line.qty} × {money(line.price)}
      <strong>{money(line.qty * line.price)}</strong></p>)}
    <p>Giảm giá <span>{money(quote.discount)}</span></p>
    <p>Tổng cộng <strong>{money(quote.total)}</strong></p>
  </section>
}

const blank = { label: '', price: '', qty: 1 }
function Editor({ latest, ...props }) {
  const [rows, setRows] = useState(latest?.items || [blank])
  const [discount, setDiscount] = useState(latest?.discount || 0)
  const total = rows.reduce((sum,row) => sum + row.qty * row.price,0)
  function change(i, key, value) {
    setRows(rows.map((row,index) => i === index ? { ...row, [key]: value } : row))
  }
  function payload() {
    const items = rows.map(({label, qty, price}) => ({ label, qty: Number(qty), price: Number(price) }))
    return { items, previous: latest?.id || 0, discount: Number(discount) }
  }
  return <Action {...props} path="quotes" payload={payload} title={latest ? 'Lưu phiên bản mới' : 'Lập báo giá'}>
    {rows.map((row,i) => <div key={i} className="quote-line">
      <label>Hạng mục {i+1}<input required maxLength={150} value={row.label} onChange={e => change(i,'label',e.target.value)} /></label>
      <label>Số lượng<input required type="number" min="1" max="999" value={row.qty} onChange={e => change(i,'qty',e.target.value)} /></label>
      <label>Đơn giá (đ)<input required type="number" min="0" max="999999999999" value={row.price} onChange={e => change(i,'price',e.target.value)} /></label>
      <button type="button" className="secondary" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_,j) => j !== i))}>Xóa</button>
    </div>)}
    <button type="button" className="secondary" disabled={rows.length >= 30} onClick={() => setRows([...rows,blank])}>Thêm hạng mục</button>
    <label>Giảm giá (đ)<input required type="number" min="0" max={total} value={discount} onChange={e => setDiscount(e.target.value)} /></label>
    <strong>Tổng cộng {money(total - discount)}</strong>
  </Action>
}

export default function Workshop({ ticket, quotes, reload }) {
  const { state } = useLocation()
  const [plan,setPlan] = useState(() => ({
    assignee_id: ticket.assignee_id, urgent: !!ticket.urgent, due_date: ticket.due_date,
  }))
  const latest = quotes[0]
  const props = { ticket, reload }
  const open = !['delivered','cancelled'].includes(ticket.status)
  function decide(form, decision) {
    if (!window.confirm(decision === 'approved' ? 'Khách đã đồng ý báo giá và xác nhận số tiền cọc?' : 'Khách từ chối báo giá và hủy phiếu?')) return
    return { quote_id: latest.id, decision, deposit: Number(form.get('deposit')) }
  }
  return <div className="workshop">
    <div className="split-detail">
      {open && <section className="card">
        <h2>Phân công và lịch hẹn</h2>
        <Action {...props} path="plan" payload={() => plan} title="Lưu phân công">
          <PlanFields value={plan} setValue={setPlan} />
        </Action>
      </section>}
      <section className="card">
        <h2>Ghi chú độc lập</h2>
        <Action {...props} path="notes" reset title="Lưu ghi chú" payload={async form => ({
          note: form.get('note'), is_internal: form.has('internal'), photo: await readPhoto(form.get('photo')),
        })}>
          <label>Nội dung<textarea name="note" required maxLength={1000} /></label>
          <PhotoField />
          <label className="inline"><input name="internal" type="checkbox" defaultChecked />Nội bộ · bỏ chọn để khách thấy nội dung</label>
        </Action>
      </section>
    </div>
    {(latest || ticket.status === 'checking') && <section className="card">
      <h2>Báo giá và tiền cọc</h2>
      <p>Đã nhận cọc {money(ticket.deposit)}</p>
      {quotes.map((q,i) => <details key={q.id} open={i === 0}>
        <summary>Phiên bản {quotes.length-i} · {decisions[q.decision]} · {money(q.total)}</summary>
        <QuoteSummary quote={q} />
        <Link state={state} className="btn secondary" to={'/tickets/' + ticket.id + '/print?quote=' + q.id}>In báo giá</Link>
      </details>)}
      {latest?.decision === 'pending' && <Action {...props} path="decision" payload={decide}>
        <label>Tổng tiền cọc sau xác nhận (đ)<input type="number" name="deposit" required min={ticket.deposit} max={latest.total} defaultValue={ticket.deposit} /></label>
        <div className="row-actions">
          <button value="approved">Khách đồng ý</button>
          <button className="secondary" value="rejected" formNoValidate>Khách từ chối</button>
        </div>
      </Action>}
      {['checking','awaiting_approval'].includes(ticket.status) && <details key={latest?.id || 0} open={ticket.status === 'checking'}>
        <summary>{latest ? 'Điều chỉnh báo giá' : 'Báo giá mới'}</summary>
        <Editor {...props} latest={latest} />
      </details>}
    </section>}
  </div>
}
