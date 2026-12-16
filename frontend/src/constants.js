// Gia tri trang thai trong database la tieng Anh, giao dien hien thi tieng Viet
export const STATUS_LABELS = {
  received: 'Đã nhận',
  checking: 'Đang kiểm tra',
  awaiting_approval: 'Chờ duyệt giá',
  repairing: 'Đang sửa',
  waiting_parts: 'Chờ linh kiện',
  quality_check: 'Kiểm tra sau sửa',
  done: 'Chờ nhận máy',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
}

export const ROLE_LABELS = {
  owner: 'Chủ tiệm',
  staff: 'Nhân viên',
}

// Goi y loai thiet bi khi tao phieu (van cho phep go tu do)
export const DEVICE_TYPES = ['Laptop', 'PC', 'Máy in', 'Màn hình', 'Khác']

// Thong tin cua hang in tren phieu nhan may. Doi thanh thong tin that cua cua hang.
export const SHOP_INFO = {
  name: 'Cửa hàng sửa chữa máy tính',
  address: '',
  phone: '',
}