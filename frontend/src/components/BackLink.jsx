import { ArrowLeft } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import './BackLink.css'

export default function BackLink({ to = '/', children = 'Danh sách phiếu' }) {
  const { state } = useLocation()
  return (
    <Link to={to} state={to === '/' ? state?.filters : state} className="back-link">
      <ArrowLeft size={17} aria-hidden="true" />
      {children}
    </Link>
  )
}
