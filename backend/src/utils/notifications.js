async function notifications(pool) {
  const [items] = await pool.query(`
    WITH upcoming AS (
      SELECT t.id, t.code, t.due_date,
             DATEDIFF(t.due_date, DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR)) AS remaining
      FROM tickets t WHERE t.status NOT IN ('delivered','cancelled')
        AND t.due_date <= DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR) + INTERVAL 1 DAY
    ), warranties AS (
      SELECT t.id, t.code, DATE(h.changed_at + INTERVAL 7 HOUR) + INTERVAL r.warranty_days DAY AS expires
      FROM tickets t JOIN repair_terms r ON r.ticket_id=t.id
      JOIN ticket_history h ON h.ticket_id=t.id AND h.kind='status' AND h.to_status='delivered'
      WHERE t.status='delivered' AND r.warranty_days>0
        AND h.id=(SELECT MAX(d.id) FROM ticket_history d WHERE d.ticket_id=t.id
                  AND d.kind='status' AND d.to_status='delivered')
    )
    SELECT t.id, t.code, q.decision AS kind, q.id AS reference,
           DATE_FORMAT(q.decided_at + INTERVAL 7 HOUR,'%Y-%m-%d %H:%i') AS label, 1 AS priority
    FROM quotes q JOIN tickets t ON t.id=q.ticket_id
    WHERE q.decision IN ('approved','rejected') AND q.decided_by IS NULL
      AND q.decided_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY
    UNION ALL
    SELECT id, code, CASE WHEN remaining<0 THEN 'overdue' WHEN remaining=0 THEN 'today' ELSE 'tomorrow' END,
           NULL, DATE_FORMAT(due_date,'%Y-%m-%d'), 2 FROM upcoming
    UNION ALL
    SELECT id, code, 'warranty', NULL, DATE_FORMAT(expires,'%Y-%m-%d'), 3
    FROM warranties WHERE expires BETWEEN DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR)
      AND DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR) + INTERVAL 7 DAY
    ORDER BY priority, CASE WHEN priority=1 THEN label END DESC, label, id
    LIMIT 50`);
  return items;
}

module.exports = notifications;
