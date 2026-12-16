const express = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const { warranty } = require('./inventory');
const { timeline, decide } = require('../utils/customerDecision');
const { maskName } = require('../utils/mask');

const router = express.Router();

// Toi da 20 lan tra cuu moi 15 phut cho moi dia chi IP, chong do ma phieu
const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Thu qua nhieu lan, vui long thu lai sau' },
});

// Khop voi bo ky tu cua ticketCode.js (bo I, O, 0, 1)
const CODE_PATTERN = /^RT-[A-HJ-NP-Z2-9]{8}$/;
const LAST4_PATTERN = /^\d{4}$/;

router.post('/decision', trackLimiter, async (req, res) => {
  const { code, phone, quote_id, decision } = req.body || {};
  if (typeof code !== 'string' || !CODE_PATTERN.test(code) ||
      typeof phone !== 'string' || !/^\d{8,15}$/.test(phone) ||
      !Number.isSafeInteger(quote_id) || quote_id < 1 || !['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Kiểm tra lại thông tin xác nhận.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const status = await decide(conn, { code, phone, quote_id, decision });
    if (status !== 200) {
      await conn.rollback();
      return res.status(status).json({ error: status === 404 ? 'Thông tin không khớp.' : 'Báo giá đã thay đổi.' });
    }
    await conn.commit();
    res.json({ decision });
  } catch {
    await conn.rollback();
    res.status(500).json({ error: 'Không lưu được phản hồi.' });
  } finally { conn.release(); }
});

// POST /api/track: khach tra cuu bang ma phieu va 4 so cuoi dien thoai
router.post('/', trackLimiter, async (req, res) => {
  const body = req.body || {};
  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  const last4 = typeof body.phone_last4 === 'string' ? body.phone_last4.trim() : '';

  if (!CODE_PATTERN.test(code) || !LAST4_PATTERN.test(last4)) {
    return res.status(400).json({ error: 'Thong tin khong hop le' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT id, code, customer_name, device_type, status, created_at, updated_at,
              DATE_FORMAT(due_date,'%Y-%m-%d') AS due_date
         FROM tickets
        WHERE code = ? AND phone_last4 = ?`,
      [code, last4]
    );

    // Sai ma hay sai 4 so cuoi deu tra cung mot thong bao,
    // de nguoi la khong biet duoc phieu co ton tai hay khong
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Khong tim thay phieu phu hop' });
    }
    const ticket = rows[0];

    // Giu nguyen moi dong lich su (de khach thay du cac buoc),
    // nhung an noi dung ghi chu noi bo va ten nhan vien
    const [history] = await pool.execute(
      `SELECT kind, to_status, IF(is_internal = 1, NULL, note) AS note, changed_at
         FROM ticket_history
        WHERE ticket_id = ? AND (kind = 'status' OR (kind = 'note' AND is_internal = 0))
        ORDER BY changed_at, id`,
      [ticket.id]
    );

    const [quotes] = await pool.execute(
      `SELECT id,items,total,discount,decision,created_at,decided_at,decided_by FROM quotes
       WHERE ticket_id=? AND decision<>'superseded' ORDER BY id DESC`, [ticket.id]);
    const current = quotes[0];
    res.set('Cache-Control', 'no-store').json({
      code: ticket.code,
      customer_name: maskName(ticket.customer_name),
      device_type: ticket.device_type,
      status: ticket.status,
      due_date: ticket.due_date,
      quote: current && {
        id: current.id, items: current.items, total: current.total, discount: current.discount,
        decision: current.decision, created_at: current.created_at,
      },
      warranty: ticket.status === 'cancelled' ? null : await warranty(ticket.id),
      created_at: ticket.created_at,
      updated_at: ticket.updated_at,
      history: timeline(history, quotes),
    });
  } catch (err) {
    console.error('Loi tra cuu phieu:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

module.exports = router;
