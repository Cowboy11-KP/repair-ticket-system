import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../services/apiClient.js'
import { formatDateTime, warrantyLabel } from '../utils/format.js'
import { PhotoField, PlanFields } from './WorkFields.jsx'
import { readPhoto } from '../utils/readPhoto.js'
import { quotePayload } from '../utils/quote.js'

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

export function QuoteSummary({ quote, deposit, payment, cancelled }) {
  return <section className="quote">
    <h3>{payment ? 'ĐÃ THANH TOÁN' : cancelled ? 'Phiếu đã hủy' : quote.id ? `Báo giá #${quote.id} · ${decisions[quote.decision]}` : 'Giá dự kiến'}</h3>
    {quote.created_at && <small>{formatDateTime(quote.created_at)}</small>}
    {quote.items.map((line,i) => <p key={i}>{line.label} · {line.qty} × {money(line.price)}
      <strong>{money(line.qty * line.price)}</strong></p>)}
    <p>Giảm giá <span>{money(quote.discount)}</span></p>
    <p>Tổng cộng <strong>{money(quote.total)}</strong></p>
    {deposit != null && !cancelled && !['superseded','rejected'].includes(quote.decision) &&
      <p>Đã cọc {money(deposit)} <strong>Còn lại {money(payment ? 0 : quote.total - deposit)}</strong></p>}
    {payment && <p>Tiền mặt {money(payment.cash)} · Chuyển khoản {money(payment.transfer)}</p>}
    {cancelled && deposit > 0 && <p>Cần hoàn cọc {money(deposit)}</p>}
  </section>
}

const blank = { label: '', price: '', qty: 1 }
function Editor({ latest, ...props }) {
  const [value, setValue] = useState(latest || props.ticket.estimate || { items: [blank], discount: 0 })
  function payload(_, action) {
    const counter = action === 'counter'
    if (counter && !window.confirm('Khách đã đồng ý giá này tại quầy?')) return
    return { ...quotePayload(value), previous: latest?.id || 0, counter_approved: counter }
  }
  return <Action {...props} path="quotes" payload={payload}>
    <QuoteFields value={value} onChange={setValue} />
    <div className="stage-actions">
      <button value="counter">Lưu giá đã thống nhất</button>
      <button value="online" className="secondary">Gửi khách duyệt</button>
    </div>
  </Action>
}

export function QuoteFields({ value, onChange }) {
  const { items: rows, discount } = value
  const setRows = items => onChange({ ...value, items })
  const setDiscount = discount => onChange({ ...value, discount })
  const total = rows.reduce((sum,row) => sum + row.qty * row.price,0)
  function change(i, key, value) {
    setRows(rows.map((row,index) => i === index ? { ...row, [key]: value } : row))
  }
  return <>
    {rows.map((row,i) => <div key={i} className="quote-line">
      <label>Hạng mục {i+1}<input required maxLength={150} value={row.label} onChange={e => change(i,'label',e.target.value)} /></label>
      <label>Số lượng<input required type="number" min="1" max="999" value={row.qty} onChange={e => change(i,'qty',e.target.value)} /></label>
      <label>Đơn giá (đ)<input required type="number" min="0" max="999999999999" value={row.price} onChange={e => change(i,'price',e.target.value)} /></label>
      <button type="button" className="secondary" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_,j) => j !== i))}>Xóa</button>
    </div>)}
    <button type="button" className="secondary" disabled={rows.length >= 30} onClick={() => setRows([...rows,blank])}>Thêm hạng mục</button>
    <label>Giảm giá (đ)<input required type="number" min="0" max={total} value={discount} onChange={e => setDiscount(e.target.value)} /></label>
    <strong>Tổng cộng {money(total - discount)}</strong>
  </>
}

function RepairCosts({ ticket, quotes, usage, reload, open }) {
  const [lots, setLots] = useState([])
  const [failed, setFailed] = useState(false)
  const [returning, setReturning] = useState(false)
  const owner = usage.other_cost !== undefined
  const approved = quotes.find(q => q.decision === 'approved')
  const cost = owner ? usage.parts.reduce((sum, p) => sum + p.qty * p.unit_cost, usage.other_cost) : 0
  const props = { ticket, reload }
  useEffect(() => {
    if (!open) return
    let active = true
    api('/api/tickets/inventory').then(rows => {
      if (active) { setLots(rows.filter(row => row.available)); setFailed(false) }
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [open, usage])
  const isReturn = !open || returning
  const options = isReturn ? usage.parts : lots
  return <div className="split-detail">
    <section className="card">
      <h2>Linh kiện trên phiếu</h2>
      {usage.parts.length === 0 && <p className="muted">Chưa sử dụng linh kiện.</p>}
      {usage.parts.map(p => <p key={p.id}>{p.qty} × {p.name} · #{p.id} {owner && <strong>{money(p.qty * p.unit_cost)}</strong>}</p>)}
      {ticket.status !== 'delivered' && (open || usage.parts.length > 0) && <>
        {open && <label>Thao tác<select value={returning ? 'return' : 'issue'} onChange={e => setReturning(e.target.value === 'return')}>
          <option value="issue">Xuất cho phiếu</option><option value="return">Hoàn về kho</option>
        </select></label>}
        {!isReturn && failed ? <p role="alert">Không tải được kho.</p> : !options.length ?
          <p className="muted">{isReturn ? 'Không có linh kiện để hoàn.' : 'Kho chưa có linh kiện khả dụng.'}</p> :
          <Action {...props} key={String(isReturn)} path="parts" reset title={isReturn ? 'Hoàn kho' : 'Xuất kho'}
            payload={form => ({ lot_id: Number(form.get('lot_id')), quantity: Number(form.get('quantity')), operation: isReturn ? 'return' : 'issue' })}>
            <label>Lô linh kiện<select name="lot_id" required defaultValue="">
              <option value="">Chọn lô</option>
              {options.map(l => <option key={l.id} value={l.id}>{l.name} · #{l.id} · {isReturn ? l.qty : l.available} chiếc</option>)}
            </select></label>
            <label>Số lượng<input type="number" required min="1" max="10000" defaultValue="1" name="quantity" /></label>
          </Action>}
        <Link to="/inventory">Xem kho linh kiện</Link>
      </>}
    </section>
    <section className="card">
      <h2>{owner ? 'Chi phí và bảo hành' : 'Bảo hành'}</h2>
      <p>{warrantyLabel(ticket.warranty)}</p>
      {owner && <>
        <p>Chi phí đã ghi nhận <strong>{money(cost)}</strong></p>
        {approved && <p>Lãi gộp ước tính <strong>{money(approved.total - cost)}</strong></p>}
        {ticket.status !== 'delivered' && <Action {...props} path="terms" title="Lưu chi phí và bảo hành"
          payload={form => ({ other_cost: Number(form.get('other_cost')), warranty_days: Number(form.get('warranty_days')) })}>
          <label>Chi phí khác, gồm tiền công (đ)<input type="number" min="0" max="999999999999" name="other_cost" defaultValue={usage.other_cost} required /></label>
          {ticket.status !== 'cancelled' && <label>Bảo hành từ ngày giao (ngày)<input name="warranty_days" type="number" min="0" max="3650" defaultValue={ticket.warranty?.days || 0} required /></label>}
        </Action>}
      </>}
    </section>
  </div>
}

export default function Workshop({ ticket, quotes, usage, reload }) {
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
    {usage && <RepairCosts {...props} quotes={quotes} usage={usage} open={open} />}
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
    {!latest && ticket.estimate && <section className="card">
      <QuoteSummary quote={ticket.estimate} payment={ticket.payment} cancelled={!open && ticket.status === 'cancelled'} />
    </section>}
    {(open || latest || ticket.deposit > 0) && <section className="card">
      <h2>Báo giá và tiền cọc</h2>
      <p>Đã nhận cọc {money(ticket.deposit)}</p>
      {ticket.status === 'cancelled' && ticket.deposit > 0 &&
        <Action {...props} path="refund" title="Xác nhận hoàn cọc"
          payload={() => window.confirm('Đã trả khách ' + money(ticket.deposit) + '?') && { amount: ticket.deposit }} />}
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
      {open && <details key={latest?.id || 0} open={!latest && !ticket.estimate}>
        <summary>{latest ? 'Điều chỉnh báo giá' : 'Báo giá mới'}</summary>
        <Editor {...props} latest={latest} />
      </details>}
    </section>}
  </div>
}
