import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { api } from '../services/apiClient.js'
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
  const [tracking, setTracking] = useState()
  const origin = tracking?.origin
  const params = new URLSearchParams(window.location.search)
  const receipt = !params.has('quote') && !params.has('label')
  useEffect(() => {
    if (!receipt) return
    let active = true
    async function refresh() {
      const config = await api('/api/tickets/track-origin').catch(() => null)
      if (active) setTracking(config)
    }
    refresh()
    const timer = setInterval(refresh, 10000)
    return () => { active = false; clearInterval(timer) }
  }, [receipt])

  if (loading && !data) return <p className="center muted">Đang tải…</p>
  if (!data) {
    return (
      <div className="center">
        <p role="alert" className="error">{error || 'Không tải được phiếu'}</p>
        <BackLink />
      </div>
    )
  }

  const quote = data.quotes.find(q => String(q.id) === params.get('quote'))
  const { ticket } = data
  const trackUrl = `${origin || window.location.origin}/track`
  if (receipt && tracking === undefined) return <p className="center">Đang kiểm tra địa chỉ QR…</p>
  const unverified = receipt && tracking?.reachable === false

  return (
    <div className="print-page">
      <div className="no-print print-actions">
        <BackLink to={`/tickets/${ticket.id}`}>Quay lại phiếu</BackLink>
        <ThemeButton />
        <button onClick={() => {
          if (!unverified || window.confirm('Chưa truy cập được địa chỉ QR. Vẫn in phiếu?')) window.print()
        }}>In phiếu</button>
      </div>
      {receipt && !origin && ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname) &&
        <p className="no-print" role="status">QR đang dùng địa chỉ máy này. Chờ kết nối Cloudflare trước khi in cho khách.</p>}
      {unverified && <p className="no-print error" role="alert">
        Chưa truy cập được tên miền tạm. Hãy thử quét QR trước khi in. Tự kiểm tra lại sau 10 giây.
      </p>}
      {receipt && !unverified && origin?.endsWith('.trycloudflare.com') &&
        <p className="no-print" role="status">QR dùng tên miền tạm. Khi khởi động lại tunnel, hãy in lại phiếu.</p>}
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
