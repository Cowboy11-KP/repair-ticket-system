import { Team, WorkMeta } from '../components/WorkFields.jsx'
import { useEffect, useRef } from 'react'
import Deadlines from '../components/Deadlines.jsx'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Laptop, Monitor, Printer, Cpu, PcCase, Plus, Search, ListFilter, Tickets } from 'lucide-react'
import { useTickets } from '../hooks/useTickets.js'
import { STATUS_LABELS } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

const filters = [['', 'Tất cả'], ...Object.entries(STATUS_LABELS)]

function TicketSearch({ value, onChange }) {
  const input = useRef(null)
  useEffect(() => {
    function focusSearch(event) {
      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest('input, textarea, select, [contenteditable]') ||
          document.querySelector('dialog[open]')) return
      event.preventDefault()
      input.current.select()
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [])
  return (
    <label className="ticket-search">
      <Search aria-hidden="true" />
      <input ref={input} type="search" aria-label="Tìm phiếu" aria-keyshortcuts="/"
        placeholder="Mã phiếu, khách, serial…" value={value} onChange={onChange} />
      {!value && <kbd aria-hidden="true">/</kbd>}
    </label>
  )
}

function Device({ type }) {
  const icons = { Laptop, PC: PcCase, 'Máy in': Printer, 'Màn hình': Monitor }
  const Icon = Object.hasOwn(icons, type) ? icons[type] : Cpu
  return <span className="device"><Icon aria-hidden="true" />{type}</span>
}

export default function TicketListPage() {
  const location = useLocation()
  const state = location.state || {}
  const navigate = useNavigate()
  const { status = '', q = '', assignee = '', due = '', page = 1 } = state || {}
  function update(values) {
    const next = { status, q, assignee, due, page: 1, ...values }
    navigate('/', { replace: true, state: next })
  }
  const { data, loading, error } = useTickets({ status, q, assignee, due, page })
  const pages = Math.ceil((data?.total || 0) / (data?.limit || 20))
  const filtered = Boolean(assignee || due || status || q.trim())

  return (
    <section className="tickets">
      <div className="page-head">
        <h1>Danh sách phiếu {data && !error && <span className="result-count">{data.total}</span>}</h1>
        <Link to="/tickets/new" state={{ filters: state }} className="btn"><Plus />Tạo phiếu mới</Link>
      </div>
      <Deadlines selected={due} onSelect={due => update({ due })} />
      <div className="ticket-panel">
        <div className="status-filters" role="group" aria-label="Lọc theo trạng thái">
          {filters.map(([value, label]) => (
            <button key={value} className="secondary" aria-pressed={status === value}
              onClick={() => update({ status: value })}>{label}</button>
          ))}
        </div>
        <div className="tools">
          <TicketSearch value={q} onChange={e => update({ q: e.target.value })} />
          <label className="status-select"><ListFilter aria-hidden="true" /><select aria-label="Trạng thái" value={status} onChange={e => update({ status: e.target.value })}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select></label>
          {filtered && <button className="secondary" onClick={() => update({ status: '', q: '', assignee: '', due: '' })}>Xóa lọc</button>}
        </div>
        <div className="work-filters">
          <Team filter value={assignee} onChange={e => update({ assignee: e.target.value })} />
        </div>
        {error ? <p className="error" role="alert">{error}</p> : (
          <div aria-busy={loading}>
            <table aria-label="Danh sách phiếu">
              <thead><tr>
                <th>Mã phiếu</th><th>Khách hàng</th><th>Thiết bị</th><th>Trạng thái</th><th>Ngày nhận</th>
              </tr></thead>
              <tbody>
                {data?.items.map(t => (
                  <tr key={t.id}>
                    <td><Link to={`/tickets/${t.id}`} state={{ filters: state }} translate="no">{t.code}<ChevronRight aria-hidden="true" /></Link></td>
                    <td>{t.customer_name}<WorkMeta ticket={t} /></td>
                    <td><Device type={t.device_type} /></td>
                    <td><span className="state" data-status={t.status}>{STATUS_LABELS[t.status] || t.status}</span></td>
                    <td><time dateTime={t.created_at}>{formatDateTime(t.created_at)}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data?.items.length && <div className="empty" role="status">
              <Tickets />
              {loading ? 'Đang tải…' : filtered ? 'Không tìm thấy phiếu phù hợp' : 'Chưa có phiếu nào'}
            </div>}
            {data && <footer aria-live="polite">{loading ? 'Đang cập nhật…' : `Tổng: ${data.total} phiếu`}
              {(pages > 1 || page > 1) && <nav aria-label="Phân trang">
                <button className="icon" disabled={loading || page === 1} aria-label="Trang trước" onClick={() => update({ page: page - 1 })}><ChevronLeft /></button>
                Trang {page} / {Math.max(page, pages)}
                <button className="icon" disabled={loading || page >= pages} aria-label="Trang sau" onClick={() => update({ page: page + 1 })}><ChevronRight /></button>
              </nav>}
            </footer>}
          </div>
        )}
      </div>
    </section>
  )
}
