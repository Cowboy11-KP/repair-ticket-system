// Online decisions have no staff actor. Keep their author and timestamp on the
// quote and merge them into the timeline without inventing a staff account.
function timeline(history, quotes) {
  const online = quotes.filter(q => q.decided_at && q.decided_by === null &&
    ['approved', 'rejected'].includes(q.decision));
  if (!online.length) return history;
  const events = online.map(q => ({
    id: 'online-' + q.id, kind: q.decision === 'approved' ? 'quote' : 'status',
    from_status: null, to_status: q.decision === 'approved' ? null : 'cancelled',
    changed_by: 'Khách hàng', changed_at: q.decided_at,
    note: (q.decision === 'approved' ? 'Đồng ý' : 'Từ chối') + ' báo giá #' + q.id + ' trực tuyến',
  }));
  return [...history, ...events].sort((a, b) => new Date(a.changed_at) - new Date(b.changed_at));
}

async function decide(conn, { code, phone, quote_id, decision }) {
  const [[ticket]] = await conn.execute(
    'SELECT id,status FROM tickets WHERE code=? AND customer_phone=? FOR UPDATE', [code, phone]);
  if (!ticket) return 404;
  if (['delivered','cancelled'].includes(ticket.status)) return 409;
  const [result] = await conn.execute(
    `UPDATE quotes SET decision=?, decided_at=UTC_TIMESTAMP(), decided_by=NULL
     WHERE id=? AND ticket_id=? AND decision='pending'`, [decision, quote_id, ticket.id]);
  if (result.affectedRows !== 1) return 409;
  const status = decision === 'approved' ? (ticket.status === 'awaiting_approval' ? 'repairing' : ticket.status) : 'cancelled';
  await conn.execute('UPDATE tickets SET status=?,updated_at=UTC_TIMESTAMP() WHERE id=?', [status, ticket.id]);
  return 200;
}

module.exports = { timeline, decide };
