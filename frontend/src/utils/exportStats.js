import { STATUS_LABELS } from '../constants.js'

function header(...labels) {
  return labels.map(value => ({ value, fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#006E63' }))
}

export async function exportStats(data) {
  const { default: writeExcelFile } = await import('write-excel-file/browser')
  const { deadlines, per_week, by_status } = data
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
  await writeExcelFile([
    {
      sheet: 'Tổng quan',
      columns: [{ width: 32 }, { width: 18 }],
      data: [
        header('Ngày báo cáo', day),
        ['Tổng số phiếu', data.total], ['Đang xử lý', data.open],
        ['Quá hạn', deadlines.overdue], ['Hẹn hôm nay', deadlines.today], ['Hẹn ngày mai', deadlines.tomorrow],
        header('Trạng thái', 'Số phiếu'),
        ...by_status.map(row => [STATUS_LABELS[row.status] || row.status, row.count]),
      ],
    },
    {
      sheet: 'Theo tuần',
      columns: [18, 16, 16, 42, 26, 26].map(width => ({ width })),
      data: [
        header('Đầu tuần', 'Phiếu mới', 'Máy đã giao', 'Báo giá đã duyệt của máy đã giao (đ)', 'Chi phí đã ghi (đ)', 'Lãi gộp ước tính (đ)'),
        ...per_week.map(row => [row.week_start, row.count, row.delivered,
          ...[row.amount, row.cost, row.profit].map(value => ({ value, format: '#,##0' }))]),
      ],
    },
  ]).toFile(`RepairDesk-${day}.xlsx`)
}
