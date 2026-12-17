import Portal from '../components/Portal.jsx'
import { Search } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import CustomerQuote from '../components/CustomerQuote.jsx'
import './tracking.css'
import { Link } from 'react-router-dom'
import { trackTicket } from '../services/trackService.js'
import { STATUS_LABELS } from '../constants.js'
import { formatDateTime, warrantyLabel } from '../utils/format.js'

// Match backend/src/routes/track.js (exclude I, O, 0 and 1).
const CODE_PATTERN = /^RT-[A-HJ-NP-Z2-9]{8}$/

export default function TrackPage() {
  const [code, setCode] = useState(() => (new URLSearchParams(location.search).get('code') || '').trim().toUpperCase())
  const [last4, setLast4] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [fields, setFields] = useState({})
  const request = useRef(0)
  const [notice, setNotice] = useState('')
  const [watch, setWatch] = useState(false)
  const refresh = useCallback(async (message = '') => {
    const id = ++request.current
    if (message) setNotice(message)
    try {
      const next = await trackTicket(code, last4)
      if (id !== request.current) return
      if (!message && JSON.stringify(next) !== JSON.stringify(result)) {
        setNotice('Phiếu có cập nhật mới. ' + STATUS_LABELS[next.status])
      } else if (!message) setNotice('Đã kiểm tra, chưa có thay đổi.')
      setResult(next)
    } catch {
      if (id === request.current) {
        setWatch(false)
        setNotice(message + ' Không tải được dữ liệu mới. Vui lòng tra cứu lại.')
      }
    }
  }, [code, last4, result])

  useEffect(() => {
    if (!watch || !result) return
    const timer = setInterval(() => {
      if (!document.hidden) refresh()
    }, 120000)
    return () => clearInterval(timer)
  }, [watch, result, refresh])

  function updateField(name, value) {
    if (name === 'code') setCode(value)
    else setLast4(value)
    request.current++
    setSubmitting(false)
    setResult(null)
    setNotice('')
    setWatch(false)
    setError('')
    setFields(previous => ({ ...previous, [name]: '' }))
  }

  function pastePhone(e) {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '')
    if (digits.length >= 4) {
      e.preventDefault()
      updateField('last4', digits.slice(-4))
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setNotice('')
    setError('')
    setResult(null)
    const errors = {}
    if (!CODE_PATTERN.test(code.trim())) {
      errors.code = code.trim()
        ? 'Mã phiếu bắt đầu bằng RT- và có 8 ký tự phía sau, không gồm I, O, 0 hoặc 1.'
        : 'Vui lòng nhập mã phiếu.'
    }
    if (last4.length !== 4) errors.last4 = 'Vui lòng nhập đủ 4 số cuối điện thoại.'
    setFields(errors)
    if (errors.code || errors.last4) {
      e.currentTarget.elements.namedItem(errors.code ? 'code' : 'last4').focus()
      return
    }

    const id = ++request.current
    setSubmitting(true)
    try {
      const ticket = await trackTicket(code.trim(), last4)
      if (id === request.current) setResult(ticket)
    } catch (err) {
      if (id !== request.current) return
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
      if (id === request.current) setSubmitting(false)
    }
  }

  return (
    <Portal>
      <h1>Tra cứu tiến độ sửa chữa</h1>
      <p className="muted">
        Nhập mã phiếu ghi trên phiếu nhận máy và 4 số cuối số điện thoại bạn đã đăng ký.
      </p>

      <form className="card form-card" onSubmit={handleSubmit} noValidate>
        <label>
          Mã phiếu
          <input
            name="code" autoComplete="off" spellCheck={false} value={code}
            onChange={(e) => updateField('code', e.target.value.trim().toUpperCase())}
            aria-invalid={!!fields.code}
            aria-describedby={fields.code ? 'code-error' : undefined}
            placeholder="RT-XXXXXXXX"
            required
          />
          {fields.code && <span id="code-error" role="alert" className="error">{fields.code}</span>}
        </label>

        <label>
          4 số cuối điện thoại
          <input
            name="last4" autoComplete="off" value={last4}
            onChange={(e) => updateField('last4', e.target.value.replace(/\D/g, '').slice(0, 4))}
            onPaste={pastePhone}
            aria-invalid={!!fields.last4}
            aria-describedby={fields.last4 ? 'phone-error' : undefined}
            inputMode="numeric"
            pattern="[0-9]{4}"
            required
          />
          {fields.last4 && <span id="phone-error" role="alert" className="error">{fields.last4}</span>}
        </label>

        {error && <p role="alert" className="error">{error}</p>}

        <button type="submit" disabled={submitting}>
          <Search size={18} aria-hidden="true" />
          {submitting ? 'Đang tra cứu…' : 'Tra cứu'}
        </button>
      </form>

      {result && (
        <div className="card result">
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

          {result.due_date && !['delivered', 'cancelled'].includes(result.status) &&
            <p>Hẹn trả máy <strong>{result.due_date.split('-').reverse().join('/')}</strong></p>}
          {result.warranty && <p><strong>{warrantyLabel(result.warranty)}</strong></p>}
          <div className="tracking-tools">
            <label className="inline"><input type="checkbox" checked={watch} onChange={e => setWatch(e.target.checked)} />Theo dõi mỗi 2 phút khi mở trang</label>
            <button className="secondary" onClick={() => refresh()}>Cập nhật</button>
          </div>
          <p role="status" className="tracking-notice">{notice}</p>
          {result.quote && <CustomerQuote key={result.code + result.quote.id} ticket={result} refresh={refresh} />}
          <h3>Tiến độ</h3>
          <ol className="timeline">
            {result.history.map((h, i) => (
              <li key={i}>
                <strong>{h.kind === 'note' ? 'Ghi chú' : h.kind === 'quote' ? 'Báo giá' : STATUS_LABELS[h.to_status] || h.to_status}</strong>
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
