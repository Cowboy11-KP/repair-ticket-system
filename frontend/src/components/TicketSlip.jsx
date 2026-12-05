import { SHOP_INFO } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

// To phieu nhan may (chi hien thi). Khong in ghi chu noi bo hay lich su xu ly.
export default function TicketSlip({ ticket, trackUrl }) {
  return (
    <article className="print-sheet">
      <h1>{SHOP_INFO.name}</h1>
      {SHOP_INFO.address && <p className="print-center">{SHOP_INFO.address}</p>}
      {SHOP_INFO.phone && <p className="print-center">Điện thoại: {SHOP_INFO.phone}</p>}

      <h2>PHIẾU NHẬN MÁY</h2>
      <div className="print-code">{ticket.code}</div>

      <dl className="print-fields">
        <dt>Ngày nhận</dt>
        <dd>{formatDateTime(ticket.created_at)}</dd>
        <dt>Khách hàng</dt>
        <dd>{ticket.customer_name}</dd>
        <dt>Điện thoại</dt>
        <dd>{ticket.customer_phone}</dd>
        <dt>Thiết bị</dt>
        <dd>{ticket.device_type}</dd>
      </dl>

      <p className="print-label">Mô tả lỗi và tình trạng bên ngoài</p>
      <div className="print-issue">{ticket.issue_description}</div>

      <p className="print-note">
        Tra cứu tiến độ sửa chữa tại: {trackUrl}
        <br />
        Nhập mã phiếu ở trên và 4 số cuối số điện thoại đã đăng ký.
      </p>
      <p className="print-note">Vui lòng mang theo phiếu này khi nhận máy.</p>

      <div className="print-sign">
        <div>Khách hàng ký tên</div>
        <div>Nhân viên nhận máy</div>
      </div>
    </article>
  )
}