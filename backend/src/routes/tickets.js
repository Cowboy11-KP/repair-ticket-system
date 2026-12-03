const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { STATUSES, TRANSITIONS, canTransition } = require('../utils/statusFlow');
const { generateTicketCode } = require('../utils/ticketCode');

const router = express.Router();

// Moi route phieu deu yeu cau dang nhap (staff va owner)
router.use(requireAuth);

function cleanString(value, maxLen) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v.length >= 1 && v.length <= maxLen ? v : null;
}

function parseId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// POST /api/tickets: tao phieu moi
router.post('/', async (req, res) => {
  const body = req.body || {};
  const customerName = cleanString(body.customer_name, 100);
  const deviceType = cleanString(body.device_type, 50);
  const issue = cleanString(body.issue_description, 2000);
  const digits =
    typeof body.customer_phone === 'string'
      ? body.customer_phone.replace(/\D/g, '')
      : '';

  if (!customerName || !deviceType || !issue || digits.length < 8 || digits.length > 15) {
    return res.status(400).json({ error: 'Du lieu phieu khong hop le' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let ticketId = null;
    let code = null;
    // Ma phieu co rang buoc UNIQUE, neu trung (rat hiem) thi sinh ma khac
    for (let attempt = 0; attempt < 5 && !ticketId; attempt += 1) {
      code = generateTicketCode();
      try {
        const [result] = await conn.execute(
          `INSERT INTO tickets
             (code, customer_name, customer_phone, phone_last4,
              device_type, issue_description, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [code, customerName, digits, digits.slice(-4), deviceType, issue, req.user.id]
        );
        ticketId = result.insertId;
      } catch (err) {
        if (err.code !== 'ER_DUP_ENTRY') throw err;
      }
    }
    if (!ticketId) throw new Error('Khong tao duoc ma phieu');

    await conn.execute(
      `INSERT INTO ticket_history
         (ticket_id, from_status, to_status, note, is_internal, changed_by)
       VALUES (?, NULL, 'received', 'Tiep nhan may', 0, ?)`,
      [ticketId, req.user.id]
    );

    await conn.commit();
    res.status(201).json({ id: ticketId, code, status: 'received' });
  } catch (err) {
    await conn.rollback();
    console.error('Loi tao phieu:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  } finally {
    conn.release();
  }
});

// GET /api/tickets?status=&q=&page=&limit=: danh sach, loc, tim kiem
router.get('/', async (req, res) => {
  const { status } = req.query;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const where = [];
  const params = [];

  if (status !== undefined) {
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Trang thai khong hop le' });
    }
    where.push('status = ?');
    params.push(status);
  }
  if (q) {
    // Escape % va _ de nguoi dung khong tu y dung ky tu dai dien
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    where.push('(code LIKE ? OR customer_name LIKE ?)');
    params.push(like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  try {
    // Dung pool.query vi LIMIT/OFFSET khong hop voi prepared statement
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM tickets ${whereSql}`,
      params
    );
    const [items] = await pool.query(
      `SELECT id, code, customer_name, device_type, status, created_at, updated_at
         FROM tickets ${whereSql}
        ORDER BY created_at DESC, id DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]
    );
    res.json({ items, page, limit, total });
  } catch (err) {
    console.error('Loi lay danh sach phieu:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

// GET /api/tickets/:id: chi tiet phieu va lich su
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Ma phieu khong hop le' });

  try {
    const [rows] = await pool.execute(
      `SELECT id, code, customer_name, customer_phone, device_type,
              issue_description, status, created_at, updated_at
         FROM tickets WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Khong tim thay phieu' });
    }
    const [history] = await pool.execute(
      `SELECT h.id, h.from_status, h.to_status, h.note, h.is_internal,
              h.changed_at, u.username AS changed_by
         FROM ticket_history h
         JOIN users u ON u.id = h.changed_by
        WHERE h.ticket_id = ?
        ORDER BY h.changed_at, h.id`,
      [id]
    );
    // allowed_next: cac trang thai duoc phep chuyen toi, de giao dien chi hien nut hop le
    res.json({
      ticket: rows[0],
      history,
      allowed_next: TRANSITIONS[rows[0].status] || [],
    });
  } catch (err) {
    console.error('Loi lay chi tiet phieu:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

// PATCH /api/tickets/:id/status: doi trang thai theo quy trinh hop le
router.patch('/:id/status', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Ma phieu khong hop le' });

  const { status, note, is_internal: isInternal } = req.body || {};
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Trang thai khong hop le' });
  }

  let cleanNote = null;
  if (note !== undefined && note !== null && note !== '') {
    cleanNote = cleanString(note, 1000);
    if (!cleanNote) {
      return res.status(400).json({ error: 'Ghi chu khong hop le' });
    }
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Khoa dong phieu de hai nguoi doi trang thai cung luc khong de len nhau
    const [rows] = await conn.execute(
      'SELECT status FROM tickets WHERE id = ? FOR UPDATE',
      [id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Khong tim thay phieu' });
    }

    const current = rows[0].status;
    if (!canTransition(current, status)) {
      await conn.rollback();
      return res
        .status(409)
        .json({ error: 'Khong the chuyen trang thai nay', from: current, to: status });
    }

    await conn.execute('UPDATE tickets SET status = ? WHERE id = ?', [status, id]);
    await conn.execute(
      `INSERT INTO ticket_history
         (ticket_id, from_status, to_status, note, is_internal, changed_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, current, status, cleanNote, isInternal === true ? 1 : 0, req.user.id]
    );

    await conn.commit();
    res.json({ id, status });
  } catch (err) {
    await conn.rollback();
    console.error('Loi doi trang thai:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  } finally {
    conn.release();
  }
});

module.exports = router;