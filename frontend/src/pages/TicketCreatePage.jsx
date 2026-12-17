import { readPhoto } from '../utils/readPhoto.js'
import { QuoteFields } from '../components/Workshop.jsx'
import { dong } from '../utils/format.js'
import { quotePayload } from '../utils/quote.js'
import { CustomerSearch } from './CustomersPage.jsx'
import { PlanFields, PhotoField } from '../components/WorkFields.jsx'
import { useCallback, useRef, useState } from 'react'
import { ContactRound, Laptop, TicketPlus } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { draftKey, readDraft, writeDraft } from '../utils/intakeDraft.js'
import BackLink from '../components/BackLink.jsx'
import { createTicket } from '../services/ticketService.js'
import { DEVICE_TYPES, STATUS_LABELS } from '../constants.js'

const fields = [
  ['brand','Hãng',80], ['model','Model',100], ['serial_no','Serial / IMEI',100],
  ['color','Màu sắc',50], ['accessories','Phụ kiện nhận kèm',500], ['condition_text','Ngoại quan',1000],
]
const EMPTY_FORM = {
  customer_name: '',
  customer_phone: '',
  device_type: '',
  issue_description: '',
}

export default function TicketCreatePage() {
  const { user } = useAuth()
  const { state } = useLocation()
  const storageKey = draftKey(user.username, state?.device?.id)
  return <IntakeForm key={storageKey} storageKey={storageKey} />
}

function IntakeForm({ storageKey }) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [initial] = useState(() => {
    const initial = { ...EMPTY_FORM }
    for (const key of ['customer_name','customer_phone','device_type','brand','model','serial_no','color'])
      initial[key] = state?.device?.[key] || ''
    return initial
  })
  const [saved] = useState(() => readDraft(storageKey))
  const [form, renderForm] = useState(saved || initial)
  const latest = useRef(form)
  const [draft, setDraft] = useState(saved ? 'Đã khôi phục bản nháp' : '')
  const [duplicate, setDuplicate] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const total = form.estimate ? form.estimate.items.reduce((sum, row) => sum + row.price * row.qty, 0) - form.estimate.discount : 0

  const setForm = useCallback(change => {
    const next = change(latest.current)
    if (next.serial_no !== latest.current.serial_no) setDuplicate(null)
    latest.current = next
    renderForm(next)
    setError('')
    setDraft(writeDraft(storageKey, next) ? 'Đã lưu nháp trong tab này' : 'Không thể lưu nháp')
  }, [storageKey])

  function discard(e) {
    if (!window.confirm('Bỏ các thay đổi và ảnh đã chọn cho phiếu này?')) return
    e.currentTarget.form.elements.photo.value = ''
    latest.current = initial
    renderForm(initial)
    setDraft(writeDraft(storageKey, null) ? '' : 'Không thể xóa nháp')
    setDuplicate(null)
    setError('')
  }
  const pick = useCallback(({ customer_name, customer_phone }) =>
    setForm(old => ({ ...old, customer_name, customer_phone })), [setForm])

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setError('')

    const digits = form.customer_phone.replace(/\D/g, '')
    if (digits.length < 8 || digits.length > 15) {
      setError('Số điện thoại cần có từ 8 đến 15 chữ số')
      return
    }

    const print = e.nativeEvent.submitter?.value === 'print'
    setSubmitting(true)
    try {
      const created = await createTicket({
        ...form, photo: await readPhoto(e.currentTarget.elements.photo.files[0]),
        estimate: form.estimate ? quotePayload(form.estimate) : undefined,
        deposit: form.estimate ? Number(form.deposit || 0) : 0,
        confirm_duplicate_id: duplicate?.id,
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        device_type: form.device_type.trim(),
        issue_description: form.issue_description.trim(),
      })
      writeDraft(storageKey, null)
      navigate(`/tickets/${created.id}${print ? '/print' : ''}`, { state, replace: true })
    } catch (err) {
      if (err.status === 409 && err.duplicate) setDuplicate(err.duplicate)
      else if (!err.status) setError(err.message)
      else if (err.status === 400) setError('Thông tin chưa hợp lệ, vui lòng kiểm tra lại')
      else setError('Không thể tạo phiếu, vui lòng thử lại')
      setSubmitting(false)
    }
  }

  return (
    <div className="create">
      <BackLink />
      <h1>Tạo phiếu mới</h1>

      <form className="card" onSubmit={handleSubmit}>
        <fieldset disabled={submitting} className="form-card">
          <div className="wide draft-notice">
            <div><strong role="status">{draft || 'Tự lưu nháp trong tab này'}</strong><small>Ảnh nội bộ không lưu trong bản nháp.</small></div>
            <button type="button" disabled={!draft} className="secondary" onClick={discard}>Bỏ nháp</button>
          </div>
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

          <CustomerSearch phone={form.customer_phone} pick={pick} />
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

          {fields.map(([name,label,max]) => <label key={name}>{label}
            <input name={name} value={form[name] || ''} onChange={update(name)} maxLength={max} />
          </label>)}
          <label className="wide">
            Mô tả lỗi
            <textarea
              rows={4}
              placeholder="Ví dụ: Máy không lên nguồn, có vết xước ở nắp…"
              name="issue_description" autoComplete="off" value={form.issue_description}
              onChange={update('issue_description')}
              maxLength={2000}
              required
            />
          </label>

          <PhotoField />
          <h2>Giá dự kiến</h2>
          <section className="wide estimate-entry">
            <label className="inline"><input type="checkbox" name="include_estimate" checked={!!form.estimate}
              onChange={e => {
                const estimate = e.target.checked ? { items: [{ label: '', qty: 1, price: '' }], discount: 0 } : null
                setForm(old => ({ ...old, estimate, deposit: '' }))
              }} />Thêm giá dự kiến vào phiếu nhận máy</label>
            <small className="muted">Có thể bổ sung giá sau. Chỉ nhập tiền cọc đã nhận từ khách.</small>
            {form.estimate && <>
              <QuoteFields value={form.estimate} onChange={estimate => setForm(old => ({ ...old, estimate }))} />
              <label>Đã nhận cọc (đ)<input name="deposit" type="number" min="0" max={Math.max(0,total)}
                placeholder="0" value={form.deposit ?? ''} onChange={update('deposit')} /></label>
              <strong>Còn lại {dong(total - (form.deposit || 0))}</strong>
            </>}
          </section>
          <h2>Phân công và lịch hẹn</h2>
          <PlanFields value={form} setValue={setForm} />
          {duplicate && <div className="wide duplicate-notice" key={duplicate.id}>
            <p role="alert">Serial / IMEI này đã có phiếu <Link to={`/tickets/${duplicate.id}`}>{duplicate.code}</Link> ({STATUS_LABELS[duplicate.status]}).</p>
            <label className="inline"><input type="checkbox" required />Tôi đã kiểm tra và muốn tạo thêm phiếu</label>
          </div>}
          {error && <p role="alert" className="error">{error}</p>}

          <button type="submit" disabled={submitting}>
            <TicketPlus aria-hidden="true" />
            {submitting ? 'Đang lưu…' : 'Lưu phiếu'}
          </button>
          <button type="submit" value="print" className="secondary" disabled={submitting}>Lưu &amp; In phiếu</button>
        </fieldset>
      </form>
    </div>
  )
}
