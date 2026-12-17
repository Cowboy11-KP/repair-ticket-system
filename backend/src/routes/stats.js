const express = require('express');
const pool = require('../db/pool');
const { countDeadlines } = require('../utils/deadlines');
const { requireAuth, requireRole } = require('../middleware/auth');
const { stages, grouped } = require('../utils/statusFlow');
const { buildWeekStarts, toUtcCutoff, fillWeeks } = require('../utils/stats');

const router = express.Router();

// Database luu gio UTC, thong ke theo tuan tinh theo gio Viet Nam (UTC+7)
const UTC_OFFSET_HOURS = 7;
const WEEKS = 8;

// Trang thai ket thuc: khong con chuyen duoc di dau nua (da giao, da huy)
const TERMINAL = ['delivered', 'cancelled'];

router.use(requireAuth, requireRole('owner'));

// GET /api/stats: so phieu theo trang thai va theo tuan
router.get('/', async (req, res) => {
  try {
    const weekStarts = buildWeekStarts(Date.now(), WEEKS, UTC_OFFSET_HOURS);
    const cutoff = toUtcCutoff(weekStarts[0], UTC_OFFSET_HOURS);

    const [statusRows] = await pool.execute(
      'SELECT status, COUNT(*) AS count FROM tickets GROUP BY status'
    );

    // UTC_OFFSET_HOURS la hang so trong code, khong phai du lieu nguoi dung
    const local = `DATE_ADD(created_at, INTERVAL ${UTC_OFFSET_HOURS} HOUR)`;
    const [weekRows] = await pool.query(
      `SELECT DATE_FORMAT(DATE_SUB(DATE(${local}), INTERVAL WEEKDAY(${local}) DAY), '%Y-%m-%d') AS week_start,
              COUNT(*) AS count
         FROM tickets
        WHERE created_at >= ?
        GROUP BY week_start
        ORDER BY week_start`,
      [cutoff]
    );

    const deliveredAt = 'DATE_ADD(h.changed_at, INTERVAL 7 HOUR)';
    const [deliveries] = await pool.query(
      `SELECT DATE_FORMAT(DATE_SUB(DATE(${deliveredAt}), INTERVAL WEEKDAY(${deliveredAt}) DAY), '%Y-%m-%d') AS week_start,
              COUNT(*) AS delivered, SUM(COALESCE(p.total,q.total,0)) AS amount,
              SUM(COALESCE(r.other_cost,0) + COALESCE((
                SELECT SUM(-m.delta * CAST(l.unit_cost AS SIGNED))
                FROM part_moves m JOIN part_lots l ON l.id=m.lot_id WHERE m.ticket_id=h.ticket_id
              ),0)) AS cost
       FROM ticket_history h
       JOIN tickets t ON t.id=h.ticket_id AND t.status='delivered'
       LEFT JOIN delivery_payments p ON p.history_id=h.id
       LEFT JOIN repair_terms r ON r.ticket_id=h.ticket_id
       LEFT JOIN quotes q ON q.id = (
         SELECT MAX(id) FROM quotes WHERE ticket_id = h.ticket_id AND decision = 'approved'
       )
       WHERE h.kind = 'status' AND h.to_status = 'delivered' AND h.changed_at >= ?
         AND h.id=(SELECT MAX(d.id) FROM ticket_history d WHERE d.ticket_id=t.id
                   AND d.kind='status' AND d.to_status='delivered')
       GROUP BY week_start ORDER BY week_start`,
      [cutoff]
    );
    const weekly = new Map(deliveries.map(row => [row.week_start, row]));
    const statusCounts = new Map();
    for (const row of statusRows) {
      const key = grouped(row.status);
      statusCounts.set(key, (statusCounts.get(key) || 0) + Number(row.count));
    }
    const byStatus = stages.map((status) => ({
      status,
      count: statusCounts.get(status) || 0,
    }));
    const total = byStatus.reduce((sum, r) => sum + r.count, 0);
    const open = byStatus
      .filter((r) => !TERMINAL.includes(r.status))
      .reduce((sum, r) => sum + r.count, 0);

    res.json({
      total,
      open,
      by_status: byStatus,
      deadlines: await countDeadlines(pool),
      per_week: fillWeeks(weekStarts, weekRows).map(week => {
        const delivery = weekly.get(week.week_start);
        const amount = Number(delivery?.amount || 0);
        const cost = Number(delivery?.cost || 0);
        return { ...week, delivered: Number(delivery?.delivered || 0), amount, cost, profit: amount - cost };
      }),
    });
  } catch (err) {
    console.error('Loi thong ke:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

module.exports = router;
