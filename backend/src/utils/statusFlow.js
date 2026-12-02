// Cac trang thai trong database (giao dien se hien thi tieng Viet)
// received: Da nhan, checking: Dang kiem tra, waiting_parts: Cho linh kien,
// done: Da xong, delivered: Da giao, cancelled: Huy
const TRANSITIONS = {
  received: ['checking', 'cancelled'],
  checking: ['waiting_parts', 'done', 'cancelled'],
  waiting_parts: ['checking', 'done', 'cancelled'],
  done: ['delivered', 'checking'], // checking: lam lai
  delivered: [],
  cancelled: [],
};

const STATUSES = Object.keys(TRANSITIONS);

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

module.exports = { TRANSITIONS, STATUSES, canTransition };