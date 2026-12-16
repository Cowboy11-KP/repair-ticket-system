import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../services/apiClient.js'
import { useAuth } from '../hooks/useAuth.js'
import './notifications.css'

const titles = {
  approved: 'Khách đồng ý báo giá', rejected: 'Khách từ chối báo giá',
  overdue: 'Quá hạn trả máy', today: 'Trả máy hôm nay', tomorrow: 'Trả máy ngày mai',
  warranty: 'Sắp hết bảo hành',
}
const itemKey = item => [item.id, item.kind, item.reference, item.label].join(':')

export default function Notifications() {
  const { user } = useAuth()
  const key = 'desk-notices:' + user.username
  const panel = useRef(null)
  const version = useRef(0)
  const [rows, setRows] = useState(null)
  const [failed, setFailed] = useState(false)
  const [seen, setSeen] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(key))) }
    catch { return new Set() }
  })
  const refresh = useCallback(() => {
    const id = ++version.current
    api('/api/tickets/notifications').then(items => {
      if (id !== version.current) return
      setRows(items)
      setFailed(false)
    }).catch(() => {
      if (id === version.current) setFailed(true)
    })
  }, [])
  useEffect(() => {
    refresh()
    const interval = setInterval(() => { if (!document.hidden) refresh() }, 60000)
    return () => clearInterval(interval)
  }, [refresh])

  const unread = rows?.filter(row => !seen.has(itemKey(row))).length || 0
  function mark(row) {
    const next = new Set(rows.map(itemKey).filter(id => !row || id === itemKey(row) || seen.has(id)))
    setSeen(next)
    try { localStorage.setItem(key, JSON.stringify([...next])) }
    catch { /* Keep the in-memory read state when storage is disabled. */ }
  }
  return <>
    <button className="icon notifications" aria-label={`Thông báo, ${unread} chưa đọc`}
      onClick={() => { panel.current.showModal(); refresh() }}>
      <Bell />{unread > 0 && <b>{unread}</b>}
    </button>
    <dialog ref={panel} className="inbox" aria-label="Thông báo" onClick={e => {
      if (e.target === panel.current) panel.current.close()
    }}>
      <div className="inbox-inner">
        <div className="page-head"><h2>Thông báo</h2>
          <button className="icon" aria-label="Đóng thông báo" onClick={() => panel.current.close()}><X /></button>
        </div>
        <p className="muted">Lịch trả máy, bảo hành trong 7 ngày tới và phản hồi báo giá 7 ngày qua.</p>
        {unread > 0 && <button className="secondary" onClick={() => mark()}>Đánh dấu tất cả đã đọc</button>}
        {failed ? <p role="alert">Không cập nhật được thông báo. <button className="secondary" onClick={refresh}>Thử lại</button></p>
          : !rows ? <p>Đang tải…</p> : !rows.length && <p>Chưa có thông báo.</p>}
        {rows?.map(item => {
          const [day,time] = item.label.split(' ')
          return <Link className="inbox-row" key={itemKey(item)} to={'/tickets/' + item.id}
            data-new={!seen.has(itemKey(item))} onClick={() => { mark(item); panel.current.close() }}>
            <strong>{titles[item.kind]}{item.reference && ' #' + item.reference}</strong>
            <small>{item.code} · {day.split('-').reverse().join('/')}{time && ' ' + time}</small>
          </Link>
        })}
        {rows?.length === 50 && <p>Đang hiển thị 50 thông báo ưu tiên.</p>}
      </div>
    </dialog>
  </>
}
