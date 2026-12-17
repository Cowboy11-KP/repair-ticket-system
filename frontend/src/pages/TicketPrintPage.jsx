import { QRCodeSVG } from 'qrcode.react'
import { QuoteSummary } from '../components/Workshop.jsx'
import { SHOP_INFO } from '../constants.js'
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

  const params = new URLSearchParams(window.location.search)
  const quote = data.quotes.find(q => String(q.id) === params.get('quote'))
  const { ticket } = data
  const trackUrl = `${window.location.origin}/track`

  return (
    <div className="print-page">
      <div className="no-print print-actions">
        <BackLink to={`/tickets/${ticket.id}`}>Quay lại phiếu</BackLink>
        <ThemeButton />
        <button onClick={() => window.print()}>In phiếu</button>
      </div>
      {params.has('label') ? <article className="device-label">
        <QRCodeSVG size={100} marginSize={4} value={window.location.origin + '/tickets/' + ticket.id} />
        <strong>{ticket.code}</strong>
        <div>{ticket.device_type} {ticket.model} {ticket.serial_no}</div>
      </article> : params.has('quote') ? <article className="print-sheet">
        <h1>{SHOP_INFO.name}</h1>
        <h2>{ticket.code} · {ticket.customer_name}</h2>
        <p>{ticket.device_type} {ticket.model} {ticket.serial_no}</p>
        {quote ? <QuoteSummary quote={quote} /> : <p>Không tìm thấy báo giá</p>}
      </article> : <TicketSlip ticket={ticket} trackUrl={trackUrl} quote={data.quotes[0] || ticket.estimate} />}
    </div>
  )
}
