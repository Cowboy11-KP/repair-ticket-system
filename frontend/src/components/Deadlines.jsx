import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/apiClient.js'

const dueLabels = { overdue: 'Quá hạn', today: 'Hẹn hôm nay', tomorrow: 'Hẹn ngày mai' }

export default function Deadlines({ counts, selected, onSelect }) {
  const [summary, setSummary] = useState(null)
  useEffect(() => {
    if (counts) return
    let active = true
    async function refresh() {
      try {
        const result = await api('/api/tickets/deadlines')
        if (active) setSummary(result)
      } catch {
        if (active) setSummary({})
      }
    }
    refresh()
    const timer = setInterval(refresh, 300000)
    return () => { active = false; clearInterval(timer) }
  }, [counts])

  const values = counts || summary
  return <section className="deadlines" aria-label="Lịch trả máy toàn cửa hàng">
    <strong>Lịch trả máy <small>Toàn cửa hàng</small></strong>
    {Object.entries(dueLabels).map(([due, label]) => {
      const content = <>{label}<b>{values?.[due] ?? '—'}</b></>
      return onSelect
        ? <button key={due} className="secondary" aria-pressed={selected === due}
            onClick={() => onSelect(selected === due ? '' : due)}>{content}</button>
        : <Link key={due} to="/" state={{ due }}>{content}</Link>
    })}
  </section>
}
