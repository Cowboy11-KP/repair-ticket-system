import { useState } from 'react'
import { decideQuote } from '../services/trackService.js'
import { dong } from '../utils/format.js'

export default function CustomerQuote({ ticket, refresh }) {
  const [choice, setChoice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const q = ticket.quote
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const phone = new FormData(form).get('phone').replace(/\D/g, '')
    if (!/^\d{8,15}$/.test(phone)) return setError('Nhập đủ số điện thoại đã đăng ký.')
    setBusy(true)
    setError('')
    try {
      await decideQuote(ticket.code, phone, q.id, choice)
      if (!form.isConnected) return
      setSent(true)
      refresh('Đã ghi nhận phản hồi của bạn.')
    } catch (err) {
      if (!form.isConnected) return
      if (err.status === 409) {
        setSent(true)
        refresh('Báo giá đã thay đổi. Vui lòng kiểm tra lại.')
      } else if (err.status === 404) setError('Số điện thoại không khớp với phiếu.')
      else if (err.status === 429) setError('Bạn đã thử nhiều lần. Vui lòng thử lại sau.')
      else setError('Chưa xác nhận được kết quả. Hãy cập nhật phiếu trước khi thử lại.')
    } finally { setBusy(false) }
  }
  return <section className="customer-quote">
    <h3>Báo giá #{q.id}</h3>
    {q.items.map((line, index) => <div className="price-line" key={index}>
      <span>{line.label}<small>{line.qty} × {dong(line.price)}</small></span>
      <strong>{dong(line.qty * line.price)}</strong>
    </div>)}
    {q.discount > 0 && <div className="price-line">Giảm giá<span>−{dong(q.discount)}</span></div>}
    <div className="price-line total">Tổng cộng<strong>{dong(q.total)}</strong></div>
    {q.decision === 'approved' && <p>Đã đồng ý báo giá.</p>}
    {q.decision === 'rejected' && <p>Đã từ chối báo giá.</p>}
    {q.decision === 'pending' && !['delivered','cancelled'].includes(ticket.status) && !sent && (
      !choice ? <div className="response-actions">
        <button onClick={() => setChoice('approved')}>Đồng ý sửa</button>
        <button className="secondary" onClick={() => setChoice('rejected')}>Từ chối</button>
      </div> : <form onSubmit={submit}>
        <p>{choice === 'approved' ? 'Bạn đồng ý sửa với tổng giá ' + dong(q.total) + '.'
          : 'Từ chối báo giá sẽ hủy phiếu sửa chữa này. Liên hệ cửa hàng nếu bạn muốn điều chỉnh báo giá.'}</p>
        <label>Số điện thoại đã đăng ký<input name="phone" type="tel" autoComplete="tel" maxLength={22} required disabled={busy} /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Đang gửi…' : choice === 'approved' ? 'Xác nhận đồng ý' : 'Xác nhận hủy phiếu'}</button>
        <button disabled={busy} type="button" className="secondary" onClick={() => { setChoice(''); setError('') }}>Quay lại</button>
      </form>
    )}
  </section>
}
