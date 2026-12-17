import { useStats } from '../hooks/useStats.js'
import { useState } from 'react'
import { Download } from 'lucide-react'
import Deadlines from '../components/Deadlines.jsx'
import { exportStats } from '../utils/exportStats.js'
import { ChartNoAxesColumn, Layers, CalendarDays, Ticket } from 'lucide-react'
import { STATUS_LABELS } from '../constants.js'

// Bieu do cot ngang don gian bang CSS, khong can thu vien
function BarList({ items }) {
  if (!items.length) return <p className="muted">Chưa có phiếu trong giai đoạn này.</p>
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)))
  return (
    <div className="bar-list">
      {items.map((i) => (
        <div className="bar-row" key={i.key} data-status={i.status}>
          <span>{i.label}</span>
          <div className="bar-track">
            <div className={i.value < 0 ? 'bar-fill loss' : 'bar-fill'} style={{ width: `${(Math.abs(i.value) / max) * 100}%` }} />
          </div>
          <span className="bar-value">{i.value.toLocaleString('vi-VN')}</span>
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
  const [metric, setMetric] = useState('count')
  const [download, setDownload] = useState('')
  async function downloadReport() {
    setDownload('busy')
    try {
      await exportStats(data)
      setDownload('')
    } catch {
      setDownload('failed')
    }
  }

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
    value: w[metric],
  }))

  return (
    <div className="overview">
      <div className="page-head">
        <h1>Thống kê</h1>
        <button onClick={downloadReport} disabled={download === 'busy'}>
          <Download aria-hidden="true" />{download === 'busy' ? 'Đang xuất…' : 'Xuất Excel'}
        </button>
      </div>
      {download === 'failed' && <p role="alert" className="error">Không thể xuất Excel. Vui lòng thử lại.</p>}

      <div className="stat-grid">
        <div className="card">
          <span className="muted"><Ticket aria-hidden="true" />Tổng số phiếu</span>
          <div className="stat-value">{data.total}</div>
        </div>
        <div className="card">
          <span className="muted"><Layers aria-hidden="true" />Đang xử lý</span>
          <div className="stat-value">{data.open}</div>
        </div>
        <div className="card">
          <span className="muted">Đã xong · Chờ giao</span>
          <div className="stat-value">{statusItems.find(item => item.key === 'done')?.value ?? 0}</div>
        </div>
        <div className="card">
          <span className="muted">Đã giao tuần này</span>
          <div className="stat-value">{weekItems.length ? data.per_week.at(-1).delivered : 0}</div>
        </div>
      </div>
      <Deadlines counts={data.deadlines} />

      <div className="charts">
        <section className="card">
          <h2><ChartNoAxesColumn aria-hidden="true" />Phiếu theo trạng thái</h2>
          <BarList items={statusItems} />
        </section>
        <section className="card">
          <h2><CalendarDays aria-hidden="true" />Hoạt động trong 8 tuần</h2>
          <div className="metrics" role="group" aria-label="Chỉ số theo tuần">
            {Object.entries({ count: 'Phiếu mới', delivered: 'Đã giao', amount: 'Doanh thu (đ)', cost: 'Chi phí (đ)', profit: 'Lãi gộp (đ)' }).map(([key, label]) =>
              <button key={key} className="secondary" aria-pressed={metric === key} onClick={() => setMetric(key)}>{label}</button>)}
          </div>
          <BarList items={weekItems} />
          {metric === 'amount' && <p className="muted">Tổng đã thu gồm tiền cọc, tính theo lần giao cuối. Phiếu cũ chưa có xác nhận thu tiền dùng báo giá đã duyệt.</p>}
          {['cost', 'profit'].includes(metric) && <p className="muted">Lãi gộp theo tuần giao máy bằng doanh thu trừ giá vốn linh kiện và chi phí khác.</p>}
          <p className="muted">Tuần bắt đầu từ thứ Hai, tính theo giờ Việt Nam.</p>
        </section>
      </div>
    </div>
  )
}
