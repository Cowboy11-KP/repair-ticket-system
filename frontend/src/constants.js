// Gia tri trang thai trong database la tieng Anh, giao dien hien thi tieng Viet
export const STATUS_LABELS = {
  received: 'Đã nhận',
  checking: 'Đang kiểm tra',
  done: 'Đã xong',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
}

export const STAGES = Object.entries(STATUS_LABELS)
for (const key of ['awaiting_approval', 'repairing', 'waiting_parts', 'quality_check']) {
  STATUS_LABELS[key] = STATUS_LABELS.checking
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
