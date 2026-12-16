export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('vi-VN')
}

export const dong = value => Number(value).toLocaleString('vi-VN') + ' đ'

export function warrantyLabel(warranty) {
  if (!warranty) return 'Chưa áp dụng bảo hành'
  if (!warranty.until_date) return `Bảo hành ${warranty.days} ngày từ khi giao máy`
  const date = warranty.until_date.split('-').reverse().join('/')
  return warranty.active ? 'Bảo hành đến hết ' + date : 'Đã hết bảo hành ngày ' + date
}
