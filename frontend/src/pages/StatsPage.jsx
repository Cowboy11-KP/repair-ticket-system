import { useStats } from '../hooks/useStats.js'
import { ChartNoAxesColumn, Layers, CalendarDays, Ticket } from 'lucide-react'
import { STATUS_LABELS } from '../constants.js'

// Bieu do cot ngang don gian bang CSS, khong can thu vien
function BarList({ items }) {
  if (!items.length) return <p className="muted">Chưa có phiếu trong giai đoạn này.</p>
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="bar-list">
      {items.map((i) => (
        <div className="bar-row" key={i.key} data-status={i.status}>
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

  if (loading && !data) return <p className="muted">Đang tải…</p>
  if (!data) return <p role="alert" className="error">{error || 'Không tải được số liệu thống kê'}</p>

  const statusItems = data.by_status.map((s) => ({
    key: s.status,
    status: s.status,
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
      <h1>Thống kê</h1>

      <div className="stat-grid">
        <div className="card">
          <span className="muted"><Ticket aria-hidden="true" />Tổng số phiếu</span>
          <div className="stat-value">{data.total}</div>
        </div>
        <div className="card">
          <span className="muted"><Layers aria-hidden="true" />Đang xử lý</span>
          <div className="stat-value">{data.open}</div>
        </div>
      </div>

      <div className="charts">
        <section className="card">
          <h2><ChartNoAxesColumn aria-hidden="true" />Phiếu theo trạng thái</h2>
          <BarList items={statusItems} />
        </section>
        <section className="card">
          <h2><CalendarDays aria-hidden="true" />Phiếu mới trong 8 tuần</h2>
          <BarList items={weekItems} />
          <p className="muted">Tuần bắt đầu từ thứ Hai, tính theo giờ Việt Nam.</p>
        </section>
      </div>
    </div>
  )
}
