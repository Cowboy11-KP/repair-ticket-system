const express = require('express');
const pool = require('../db/pool');
const { requireAuth, requireRole } = require('../middleware/auth');
const { STATUSES, TRANSITIONS } = require('../utils/statusFlow');
const { buildWeekStarts, toUtcCutoff, fillWeeks } = require('../utils/stats');

const router = express.Router();

// Database luu gio UTC, thong ke theo tuan tinh theo gio Viet Nam (UTC+7)
const UTC_OFFSET_HOURS = 7;
const WEEKS = 8;

// Trang thai ket thuc: khong con chuyen duoc di dau nua (da giao, da huy)
const TERMINAL = STATUSES.filter((s) => TRANSITIONS[s].length === 0);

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

    const statusCounts = new Map(statusRows.map((r) => [r.status, Number(r.count)]));
    const byStatus = STATUSES.map((status) => ({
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
      per_week: fillWeeks(weekStarts, weekRows),
    });
  } catch (err) {
    console.error('Loi thong ke:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

module.exports = router;