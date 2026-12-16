import { useState } from 'react'
import { ContactRound, Laptop, TicketPlus } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import BackLink from '../components/BackLink.jsx'
import { createTicket } from '../services/ticketService.js'
import { DEVICE_TYPES } from '../constants.js'

const EMPTY_FORM = {
  customer_name: '',
  customer_phone: '',
  device_type: '',
  issue_description: '',
}

export default function TicketCreatePage() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const digits = form.customer_phone.replace(/\D/g, '')
    if (digits.length < 8 || digits.length > 15) {
      setError('Số điện thoại cần có từ 8 đến 15 chữ số')
      return
    }

    setSubmitting(true)
    try {
      const created = await createTicket({
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        device_type: form.device_type.trim(),
        issue_description: form.issue_description.trim(),
      })
      navigate(`/tickets/${created.id}`, { state })
    } catch (err) {
      if (err.status === 400) setError('Thông tin chưa hợp lệ, vui lòng kiểm tra lại')
      else setError('Không thể tạo phiếu, vui lòng thử lại')
      setSubmitting(false)
    }
  }

  return (
    <div className="create">
      <BackLink />
      <h1>Tạo phiếu mới</h1>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2><ContactRound aria-hidden="true" />Thông tin khách hàng</h2>
        <label>
          Tên khách hàng
          <input
            name="customer_name" autoComplete="off" value={form.customer_name}
            onChange={update('customer_name')}
            maxLength={100}
            required
          />
        </label>

        <label>
          Số điện thoại
          <input
            type="tel"
            name="customer_phone" autoComplete="off" value={form.customer_phone}
            onChange={update('customer_phone')}
            maxLength={20}
            required
          />
        </label>

        <h2><Laptop aria-hidden="true" />Thiết bị tiếp nhận</h2>
        <label className="wide">
          Loại thiết bị
          <input
            placeholder="Ví dụ: Laptop…" list="device-types"
            name="device_type" autoComplete="off" value={form.device_type}
            onChange={update('device_type')}
            maxLength={50}
            required
          />
          <datalist id="device-types">
            {DEVICE_TYPES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>

        <label className="wide">
          Mô tả lỗi và tình trạng bên ngoài
          <textarea
            rows={4}
            placeholder="Ví dụ: Máy không lên nguồn, có vết xước ở nắp…"
            name="issue_description" autoComplete="off" value={form.issue_description}
            onChange={update('issue_description')}
            maxLength={2000}
            required
          />
        </label>

        {error && <p role="alert" className="error">{error}</p>}

        <button type="submit" disabled={submitting}>
          <TicketPlus aria-hidden="true" />
          {submitting ? 'Đang tạo…' : 'Tạo phiếu'}
        </button>
      </form>
    </div>
  )
}
