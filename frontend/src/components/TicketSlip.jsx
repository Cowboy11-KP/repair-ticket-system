import { QRCodeSVG } from 'qrcode.react'
import { QuoteSummary } from './Workshop.jsx'
import { SHOP_INFO } from '../constants.js'
import { formatDateTime, warrantyLabel } from '../utils/format.js'

// To phieu nhan may (chi hien thi). Khong in ghi chu noi bo hay lich su xu ly.
export default function TicketSlip({ ticket, trackUrl, quote }) {
  return (
    <article className="print-sheet">
      <h1>{SHOP_INFO.name}</h1>
      {SHOP_INFO.address && <p className="print-center">{SHOP_INFO.address}</p>}
      {SHOP_INFO.phone && <p className="print-center">Điện thoại: {SHOP_INFO.phone}</p>}

      <h2>Phiếu nhận máy</h2>
      <div className="print-code">{ticket.code}</div>
      {ticket.warranty && <p>{warrantyLabel(ticket.warranty)}</p>}

      <dl className="print-fields">
        <dt>Ngày nhận</dt>
        <dd>{formatDateTime(ticket.created_at)}</dd>
        <dt>Khách hàng</dt>
        <dd>{ticket.customer_name}</dd>
        <dt>Điện thoại</dt>
        <dd>{ticket.customer_phone}</dd>
        <dt>Thiết bị</dt>
        <dd>{[ticket.device_type,ticket.brand,ticket.model,ticket.serial_no,ticket.color].filter(Boolean).join(' · ')}</dd>
        <dt>Phụ kiện</dt><dd>{ticket.accessories || '—'}</dd>
        <dt>Ngoại quan</dt><dd>{ticket.condition_text || '—'}</dd>
        <dt>Hẹn trả</dt><dd>{ticket.due_date?.split('-').reverse().join('/') || '—'}</dd>
      </dl>

      <p className="print-label">Mô tả lỗi</p>
      <div className="print-issue">{ticket.issue_description}</div>
      {quote && <QuoteSummary quote={quote} payment={ticket.payment} cancelled={ticket.status === 'cancelled'}
        deposit={ticket.status === 'delivered' && !ticket.payment ? null : ticket.deposit} />}

      <p className="print-note">
        <QRCodeSVG size={112} marginSize={4} value={trackUrl + '?code=' + encodeURIComponent(ticket.code)} />
        <span>Tra cứu tiến độ sửa chữa tại: {trackUrl}
        <br />
        Nhập mã phiếu ở trên và 4 số cuối số điện thoại đã đăng ký.</span>
      </p>
      <p className="print-note">Vui lòng mang theo phiếu này khi nhận máy.</p>

      <div className="print-sign">
        <div>Khách hàng ký tên</div>
        <div>Nhân viên nhận máy</div>
      </div>
    </article>
  )
}
