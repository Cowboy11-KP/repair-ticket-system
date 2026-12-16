const express = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const { warranty } = require('./inventory');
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
      `SELECT id, code, customer_name, device_type, status, created_at, updated_at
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

    res.json({
      code: ticket.code,
      customer_name: maskName(ticket.customer_name),
      device_type: ticket.device_type,
      status: ticket.status,
      warranty: ticket.status === 'cancelled' ? null : await warranty(ticket.id),
      created_at: ticket.created_at,
      updated_at: ticket.updated_at,
      history,
    });
  } catch (err) {
    console.error('Loi tra cuu phieu:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

module.exports = router;
