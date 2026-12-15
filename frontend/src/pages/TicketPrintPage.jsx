import ThemeButton from '../components/ThemeButton.jsx'
import { useParams } from 'react-router-dom'
import BackLink from '../components/BackLink.jsx'
import { useTicket } from '../hooks/useTicket.js'
import TicketSlip from '../components/TicketSlip.jsx'

// Trang in phieu nhan may, khong co thanh dieu huong. Dung chuc nang in cua trinh duyet.
export default function TicketPrintPage() {
  const { id } = useParams()
  const { data, loading, error } = useTicket(id)

  if (loading && !data) return <p className="center muted">Đang tải…</p>
  if (!data) {
    return (
      <div className="center">
        <p role="alert" className="error">{error || 'Không tải được phiếu'}</p>
        <BackLink />
      </div>
    )
  }

  const { ticket } = data
  const trackUrl = `${window.location.origin}/track`

  return (
    <div className="print-page">
      <div className="no-print print-actions">
        <BackLink to={`/tickets/${ticket.id}`}>Quay lại phiếu</BackLink>
        <ThemeButton />
        <button onClick={() => window.print()}>In phiếu</button>
      </div>
      <TicketSlip ticket={ticket} trackUrl={trackUrl} />
    </div>
  )
}
