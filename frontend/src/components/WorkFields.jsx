import { useEffect, useState } from 'react'
import { api } from '../services/apiClient.js'

export function Team({ value, onChange, filter = false }) {
  const [team, setTeam] = useState([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    api('/api/tickets/team').then(setTeam).catch(() => setFailed(true))
  }, [])
  return <label>Người phụ trách
    <select name="assignee_id" value={value || ''} onChange={onChange}>
      <option value="">{filter ? 'Tất cả nhân viên' : 'Chưa phân công'}</option>
      {filter && <option value="me">Công việc của tôi</option>}
      {filter && <option value="none">Chưa phân công</option>}
      {!filter && value && !team.some(u => String(u.id) === String(value)) &&
        <option value={value} disabled>Người phụ trách hiện tại</option>}
      {team.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
    </select>
    {failed && <small role="alert">Không tải được danh sách nhân viên</small>}
  </label>
}

export function PlanFields({ value, setValue }) {
  function change(e) {
    const { name, type, checked, value } = e.target
    setValue(old => ({ ...old, [name]: type === 'checkbox' ? checked : value }))
  }
  return <>
    <Team value={value.assignee_id} onChange={change} />
    <label>Ngày hẹn trả<input type="date" name="due_date" value={value.due_date || ''} onChange={change} /></label>
    <label className="inline"><input type="checkbox" name="urgent" checked={!!value.urgent} onChange={change} />Ưu tiên gấp</label>
  </>
}

export function PhotoField() {
  return <label className="wide">Ảnh nội bộ (tùy chọn)
    <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
  </label>
}

export function WorkMeta({ ticket }) {
  return <span className="work-meta">
    {ticket.urgent === 1 && <strong>Gấp</strong>}
    {ticket.technician || 'Chưa phân công'}
    {ticket.due_date && <span className={ticket.overdue ? 'late' : ''}>
      {ticket.overdue ? 'Quá hạn' : 'Hẹn'} {ticket.due_date.split('-').reverse().join('/')}
    </span>}
  </span>
}
