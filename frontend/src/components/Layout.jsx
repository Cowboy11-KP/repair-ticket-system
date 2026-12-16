import ThemeButton from './ThemeButton.jsx'
import Notifications from './Notifications.jsx'
import { Package } from 'lucide-react'
import Brand from './Brand.jsx'
import { useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Highlight, HighlightItem } from '@animate-ui/react/primitives/effects/highlight'
import { useReducedMotion } from 'motion/react'
import { ContactRound, ChartColumn, Users, Ticket, TicketPlus, LogOut, PanelLeft, Menu, X, CalendarDays } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { ROLE_LABELS } from '../constants.js'
import '@fontsource-variable/inter'
import '../workspace.css'

function Sidebar({ close }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const reduce = useReducedMotion()
  const links = [['/', 'Danh sách phiếu', Ticket], ['/tickets/new', 'Tạo phiếu', TicketPlus], ['/customers', 'Khách hàng', ContactRound]]
  links.push(['/inventory', 'Kho linh kiện', Package])
  if (user.role === 'owner') links.push(['/stats', 'Thống kê', ChartColumn], ['/users', 'Tài khoản', Users])
  const active = links.find(([path]) => path === pathname)?.[0] ?? '/'
  return (
    <div className="rail">
      <div className="rail-brand">
        <Link to="/" onClick={close} aria-label="RepairDesk"><Brand /></Link>
        {close && <button className="icon" onClick={close} aria-label="Đóng menu"><X /></button>}
      </div>
      <nav aria-label="Điều hướng chính">
        <Highlight controlledItems value={active} click={false} className="nav-highlight"
          transition={{ duration: reduce ? 0 : 0.18 }}>
          {links.map(([path, label, Icon]) => (
            <HighlightItem key={path} value={path} className="nav-slot">
              <Link to={path} title={label} aria-label={label} onClick={close}
                aria-current={active === path ? 'page' : undefined}>
                <Icon /><span>{label}</span>
              </Link>
            </HighlightItem>
          ))}
        </Highlight>
      </nav>
      <div className="account">
        <strong>{user.username[0]?.toUpperCase()}</strong>
        <span>{user.username}<small>{ROLE_LABELS[user.role] || user.role}</small></span>
        <button className="icon" title="Đăng xuất" aria-label="Đăng xuất" onClick={logout}><LogOut /></button>
      </div>
    </div>
  )
}

export default function Layout() {
  const drawer = useRef(null)
  const [compact, setCompact] = useState(false)
  return (
    <div className={compact ? 'desk compact' : 'desk'}>
      <a href="#content" className="skip">Đến nội dung chính</a>
      <aside><Sidebar /></aside>
      <dialog ref={drawer} aria-label="Menu" onClick={e => {
        if (e.target === drawer.current) drawer.current.close()
      }}>
        <Sidebar close={() => drawer.current.close()} />
      </dialog>
      <div className="work">
        <header>
          <button className="icon fold" aria-label={compact ? 'Mở rộng menu' : 'Thu gọn menu'}
            onClick={() => setCompact(!compact)}><PanelLeft /></button>
          <button className="icon mobile" aria-label="Mở menu" onClick={() => drawer.current.showModal()}><Menu /></button>
          <span>Quản lý sửa chữa</span>
          <time className="work-date">
            <CalendarDays aria-hidden="true" />
            {new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
          </time>
          <Notifications />
          <ThemeButton />
        </header>
        <main id="content" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  )
}
