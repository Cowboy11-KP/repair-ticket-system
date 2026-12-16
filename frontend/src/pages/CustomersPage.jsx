import { ChevronDown, Laptop, Plus, Search, UsersRound, RotateCcw } from 'lucide-react'
import './customers.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/apiClient.js'
import { STATUS_LABELS } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

export function CustomerSearch({ phone, pick }) {
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [result, setResult] = useState(null)
  const q = pick ? phone.replace(/\D/g, '') : query.trim()
  useEffect(() => {
    if (pick && q.length < 8) return
    let active = true
    const timer = setTimeout(() => {
      api('/api/tickets/customers/search', { method: 'POST', body: { q, offset } })
        .then(rows => { if (active) setResult({ q, offset, rows }) })
        .catch(() => { if (active) setResult({ q, offset, error: true }) })
    }, 280)
    return () => { active = false; clearTimeout(timer) }
  }, [q, offset, pick])
  const current = result?.q === q && result.offset === offset ? result : null
  if (pick && !current?.rows?.length) return null
  if (pick) return <div className="customer-search wide">
    {current.rows.slice(0,20).map(row => <button key={row.id} className="secondary" type="button"
      onClick={() => pick(row)}>Dùng hồ sơ {row.customer_name} · {row.customer_phone}</button>)}
  </div>
  const rows = current?.rows?.slice(0,20)
  return <div className="ticket-panel directory">
    <div className="tools">
      <label className="ticket-search"><Search aria-hidden="true" />
        <input type="search" aria-label="Tìm khách hàng hoặc thiết bị" placeholder="Tên, điện thoại hoặc serial…"
          value={query} onChange={e => { setQuery(e.target.value); setOffset(0) }} />
      </label>
      {query && <button className="secondary" onClick={() => {setQuery(''); setOffset(0)}}>Xóa tìm kiếm</button>}
    </div>
    {!current && <p role="status">Đang tải…</p>}
    {current?.error && <p role="alert">Không tải được hồ sơ. Hãy tải lại trang.</p>}
    {rows?.length === 0 && <div className="directory-empty" role="status"><UsersRound />
      {q ? 'Không tìm thấy hồ sơ phù hợp' : 'Hồ sơ khách hàng sẽ xuất hiện khi tạo phiếu đầu tiên.'}</div>}
    {!!rows?.length && <>
      <div className="directory-grid directory-heading" aria-hidden="true">
        <span>Khách hàng</span><span>Điện thoại</span><span>Lần tiếp nhận</span><span>Gần nhất</span>
      </div>
      {rows.map(row => <Profile key={row.id} row={row} />)}
      <footer>
        <span>{offset ? 'Hồ sơ ' + (offset+1) + '–' + (offset+rows.length) : rows.length + ' hồ sơ' + (current.rows.length > 20 ? ' trên trang này' : '')}</span>
        {!!offset && <button className="secondary" onClick={() => setOffset(offset - 20)}>Trang trước</button>}
        {current.rows.length > 20 && <button className="secondary" onClick={() => setOffset(offset + 20)}>Trang sau</button>}
      </footer>
    </>}
  </div>
}

function Profile({ row }) {

  const [tickets, setTickets] = useState(null)
  const [error, setError] = useState(false)
  async function load(e) {
    if (!e.currentTarget.open || tickets) return
    setError(false)
    try { setTickets(await api('/api/tickets/customers/' + row.id)) }
    catch { setError(true) }
  }
  const devices = new Map()
  for (const t of tickets || []) {
    const key = t.serial_no?.toUpperCase() || t.id
    if (!devices.has(key)) devices.set(key, [])
    devices.get(key).push(t)
  }
  const initials = row.customer_name.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase()
  return <details onToggle={load}>
    <summary className="directory-grid">
      <span className="person"><span aria-hidden="true">{initials}</span>{row.customer_name}</span>
      <span className="contact-number">{row.customer_phone}</span>
      <span className="visits">{row.visits} lần</span>
      <time dateTime={row.last_visit}>{new Date(row.last_visit).toLocaleDateString('vi-VN')}</time>
      <ChevronDown aria-hidden="true" />
    </summary>
    <div className="customer-history">
      {error && <p role="alert">Không tải được lịch sử. Đóng và mở lại hồ sơ để thử lại.</p>}
      {!tickets && !error && <p role="status">Đang tải lịch sử…</p>}
      {tickets && <div className="history-heading">
        <strong>Lịch sử tiếp nhận</strong>
        <span>Tổng cọc đã nhận <b>{tickets.reduce((sum,t) => sum + Number(t.deposit),0).toLocaleString('vi-VN')} đ</b></span>
      </div>}
      {[...devices].map(([key, rows]) => {
        const t = rows[0]
        return <section key={key}>
          <div className="machine">
            <Laptop aria-hidden="true" />
            <div><h3>{[t.device_type,t.brand,t.model,t.color].filter(Boolean).join(' · ')}</h3>
              {t.serial_no && <small>Serial · {t.serial_no}</small>}
            </div>
            <Link className="btn secondary" to="/tickets/new" state={{ device: t }}><RotateCcw />Nhận lại máy này</Link>
          </div>
          {rows.map(item => <div className="visit" key={item.id}>
            <Link to={'/tickets/' + item.id}>{item.code}</Link>
            <time dateTime={item.created_at}>{formatDateTime(item.created_at)}</time>
            <span className="state" data-status={item.status}>{STATUS_LABELS[item.status]}</span>
            {item.approved != null && <span>Đã duyệt <b>{Number(item.approved).toLocaleString('vi-VN')} đ</b></span>}
          </div>)}
        </section>
      })}
    </div>
  </details>
}

export default function CustomersPage() {
  return <section className="customers">
    <div className="page-head">
      <h1>Khách hàng và thiết bị</h1>
      <Link className="btn" to="/tickets/new"><Plus />Tạo phiếu mới</Link>
    </div>
    <CustomerSearch />
  </section>
}
