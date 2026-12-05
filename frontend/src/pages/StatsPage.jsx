import { useStats } from '../hooks/useStats.js'
import { STATUS_LABELS } from '../constants.js'

// Bieu do cot ngang don gian bang CSS, khong can thu vien
function BarList({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="bar-list">
      {items.map((i) => (
        <div className="bar-row" key={i.key}>
          <span>{i.label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
          <span className="bar-value">{i.value}</span>
        </div>
      ))}
    </div>
  )
}

// '2026-11-30' -> '30/11'
function formatWeek(weekStart) {
  const [, month, day] = weekStart.split('-')
  return `${day}/${month}`
}

export default function StatsPage() {
  const { data, loading, error } = useStats()

  if (loading && !data) return <p className="muted">Đang tải...</p>
  if (!data) return <p className="error">{error || 'Không tải được số liệu thống kê'}</p>

  const statusItems = data.by_status.map((s) => ({
    key: s.status,
    label: STATUS_LABELS[s.status] || s.status,
    value: s.count,
  }))
  const weekItems = data.per_week.map((w) => ({
    key: w.week_start,
    label: `Tuần ${formatWeek(w.week_start)}`,
    value: w.count,
  }))

  return (
    <div>
      <h2>Thống kê</h2>

      <div className="stat-grid">
        <div className="card">
          <span className="muted">Tổng số phiếu</span>
          <div className="stat-value">{data.total}</div>
        </div>
        <div className="card">
          <span className="muted">Đang xử lý</span>
          <div className="stat-value">{data.open}</div>
        </div>
      </div>

      <h3>Phiếu theo trạng thái</h3>
      <BarList items={statusItems} />

      <h3>Phiếu mới theo tuần (8 tuần gần nhất)</h3>
      <BarList items={weekItems} />
      <p className="muted">Tuần bắt đầu từ thứ Hai, tính theo giờ Việt Nam.</p>
    </div>
  )
}