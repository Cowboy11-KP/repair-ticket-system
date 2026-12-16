import Portal from '../components/Portal.jsx'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { trackTicket } from '../services/trackService.js'
import { STATUS_LABELS } from '../constants.js'
import { formatDateTime } from '../utils/format.js'

// Trang cong khai: khach khong can dang nhap
export default function TrackPage() {
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('code') || '')
  const [last4, setLast4] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)
    setSubmitting(true)
    try {
      setResult(await trackTicket(code.trim(), last4.trim()))
    } catch (err) {
      if (err.status === 404) {
        setError('Không tìm thấy phiếu. Vui lòng kiểm tra lại mã phiếu và 4 số cuối điện thoại.')
      } else if (err.status === 429) {
        setError('Bạn thử quá nhiều lần, vui lòng thử lại sau ít phút.')
      } else if (err.status === 400) {
        setError('Mã phiếu hoặc 4 số cuối điện thoại chưa đúng định dạng.')
      } else {
        setError('Không thể tra cứu lúc này, vui lòng thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Portal>
      <h1>Tra cứu tiến độ sửa chữa</h1>
      <p className="muted">
        Nhập mã phiếu ghi trên phiếu nhận máy và 4 số cuối số điện thoại bạn đã đăng ký.
      </p>

      <form className="card form-card" onSubmit={handleSubmit}>
        <label>
          Mã phiếu
          <input
            name="code" autoComplete="off" spellCheck={false} value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="RT-XXXXXXXX"
            maxLength={11}
            required
          />
        </label>

        <label>
          4 số cuối điện thoại
          <input
            name="last4" autoComplete="off" value={last4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            inputMode="numeric"
            pattern="[0-9]{4}"
            required
          />
        </label>

        {error && <p role="alert" className="error">{error}</p>}

        <button type="submit" disabled={submitting}>
          <Search size={18} aria-hidden="true" />
          {submitting ? 'Đang tra cứu…' : 'Tra cứu'}
        </button>
      </form>

      {result && (
        <div className="card result" role="status">
          <div className="page-head">
            <h2>{result.code}</h2>
            <span className="state" data-status={result.status}>{STATUS_LABELS[result.status] || result.status}</span>
          </div>
          <p>
            Khách hàng: {result.customer_name}
            <br />
            Thiết bị: {result.device_type}
            <br />
            Cập nhật lần cuối: {formatDateTime(result.updated_at)}
          </p>

          <h3>Tiến độ</h3>
          <ol className="timeline">
            {result.history.map((h, i) => (
              <li key={i}>
                <strong>{h.kind === 'note' ? 'Ghi chú' : STATUS_LABELS[h.to_status] || h.to_status}</strong>
                <span className="muted"> · {formatDateTime(h.changed_at)}</span>
                {h.note && <div>{h.note}</div>}
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="muted portal-switch">
        Dành cho nhân viên: <Link to="/login">Đăng nhập</Link>
      </p>
    </Portal>
  )
}
