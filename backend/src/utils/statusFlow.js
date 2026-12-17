const stages = ['received', 'checking', 'done', 'delivered', 'cancelled'];
const legacy = ['awaiting_approval', 'repairing', 'waiting_parts', 'quality_check'];
const STATUSES = [...stages, ...legacy];
const grouped = status => legacy.includes(status) ? 'checking' : status;

function nextStatuses(from, role) {
  if (!STATUSES.includes(from) || (from === 'delivered' && role !== 'owner')) return [];
  return stages.filter(s => s !== grouped(from));
}

module.exports = { STATUSES, stages, grouped, nextStatuses };
