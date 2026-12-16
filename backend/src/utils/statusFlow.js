// Cac trang thai trong database (giao dien se hien thi tieng Viet)
// received: Da nhan, checking: Dang kiem tra, waiting_parts: Cho linh kien,
// done: Da xong, delivered: Da giao, cancelled: Huy
// Approval and refusal are recorded by the quote handler, not by a manual status change.
const TRANSITIONS = {
  received: ['checking', 'cancelled'],
  checking: ['cancelled'],
  awaiting_approval: [],
  repairing: ['waiting_parts', 'quality_check', 'cancelled'],
  waiting_parts: ['repairing', 'cancelled'],
  quality_check: ['repairing', 'done'],
  done: ['delivered', 'checking'],
  delivered: [],
  cancelled: [],
};

const STATUSES = Object.keys(TRANSITIONS);

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

module.exports = { TRANSITIONS, STATUSES, canTransition };