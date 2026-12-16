import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PackagePlus, History } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { api } from '../services/apiClient.js'
import { formatDateTime, dong } from '../utils/format.js'
import './inventory.css'

const base = '/api/tickets/inventory'

function Receipt({ onSave }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setError('')
    try {
      const lot = await api(base, { method: 'POST', body: {
        name: values.get('name'), quantity: Number(values.get('quantity')), unit_cost: Number(values.get('unit_cost')),
      } })
      form.reset()
      onSave(lot.id)
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }
  return <form className="card receipt" onSubmit={submit}>
    <label>Tên linh kiện<input name="name" required maxLength={120} placeholder="Ví dụ: RAM DDR4 8 GB" /></label>
    <label>Số lượng<input type="number" name="quantity" min="1" max="10000" required defaultValue="1" /></label>
    <label>Giá nhập mỗi chiếc (đ)<input type="number" name="unit_cost" min="0" max="999999999" required /></label>
    <button disabled={busy}><PackagePlus aria-hidden="true" />{busy ? 'Đang nhập…' : 'Nhập lô mới'}</button>
    {error && <span className="error" role="alert">{error}</span>}
  </form>
}

function MovementLog({ lot }) {
  const [rows, setRows] = useState([])
  const [before, setBefore] = useState('')
  const [status, setStatus] = useState('loading')
  useEffect(() => {
    let current = true
    api(base + '/moves?lot=' + lot + '&before=' + before).then(page => {
      if (!current) return
      setRows(prev => [...prev, ...page])
      setStatus(page.length === 30 ? 'more' : 'end')
    }).catch(() => { if (current) setStatus('error') })
    return () => { current = false }
  }, [before, lot])
  return <>
    {rows.map(row => <div className="movement" key={row.id}>
      <span className={row.delta > 0 ? 'positive' : ''}>{row.delta > 0 ? '+' : ''}{row.delta}</span>
      <div><strong>{row.name} · #{row.lot_id}</strong>
        <small>{!row.code ? 'Nhập kho' : row.delta > 0 ? 'Hoàn kho' : 'Xuất kho'} · {row.username} · {formatDateTime(row.created_at)}</small></div>
      {row.code && <Link to={'/tickets/' + row.ticket_id}>{row.code}</Link>}
    </div>)}
    {status === 'more' && <button className="secondary" onClick={() => {
      setStatus('loading')
      setBefore(rows.at(-1).id)
    }}>Xem thêm</button>}
    {status === 'loading' && <p>Đang tải…</p>}
    {status === 'error' && <p role="alert">Không tải được lịch sử kho.</p>}
    {status === 'end' && !rows.length && <p>Chưa có giao dịch.</p>}
  </>
}

export default function InventoryPage() {
  const { user } = useAuth()
  const owner = user.role === 'owner'
  const [lots, setLots] = useState(null)
  const [saved, setSaved] = useState(0)
  const [query, setQuery] = useState('')
  const [lot, setLot] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    let current = true
    api(base).then(rows => {
      if (current) { setLots(rows); setError(false) }
    }).catch(() => { if (current) setError(true) })
    return () => { current = false }
  }, [saved])
  const filtered = (lots || []).filter(row => (row.name + ' #' + row.id).toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="inventory">
    <h1>Kho linh kiện</h1>
    <p className="muted">Xuất và hoàn linh kiện tại trang chi tiết phiếu sửa chữa.</p>
    {owner && <Receipt onSave={id => { setSaved(id); setQuery(''); setLot('') }} />}
    {saved > 0 && <p role="status">Đã nhập lô #{saved}.</p>}
    {error ? <p role="alert">Không tải được kho. Vui lòng tải lại trang.</p> : !lots ? <p>Đang tải…</p> :
      <div className="split-detail">
        <section className="card">
          <h2>Tồn kho · {lots.reduce((n,l) => n + l.available, 0)} chiếc</h2>
          {owner && <p>Giá vốn tồn kho <strong>{dong(lots.reduce((n,l) => n + l.available * l.unit_cost, 0))}</strong></p>}
          <input type="search" aria-label="Tìm linh kiện" placeholder="Tìm tên hoặc #lô" value={query} onChange={e => setQuery(e.target.value)} />
          {!filtered.length && <p>{lots.length ? 'Không tìm thấy lô phù hợp.' : 'Chưa có lô linh kiện.'}</p>}
          {filtered.map(row => <button key={row.id} className="secondary lot" aria-pressed={lot === row.id}
            onClick={() => setLot(lot === row.id ? '' : row.id)}>
            <span>{row.name} · #{row.id}<small>{formatDateTime(row.received_at)}{owner && ' · ' + dong(row.unit_cost) + '/chiếc'}</small></span>
            <b>{row.available || 'Hết'}</b>
          </button>)}
        </section>
        <section className="card">
          <h2><History aria-hidden="true" />Lịch sử nhập xuất</h2>
          {lot && <button className="secondary" onClick={() => setLot('')}>Bỏ lọc lô #{lot}</button>}
          <MovementLog key={lot + ':' + saved} lot={lot} />
        </section>
      </div>}
  </div>
}
