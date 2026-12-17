const express = require('express');
const { createHash } = require('node:crypto');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { STATUSES, nextStatuses, grouped } = require('../utils/statusFlow');
const { generateTicketCode } = require('../utils/ticketCode');
const { cleanString, parseId } = require('../utils/validate');

const router = express.Router();

// Moi route phieu deu yeu cau dang nhap (staff va owner)
const workshop = require('./workshop');
const inventory = require('./inventory');
const { timeline } = require('../utils/customerDecision');
const notifications = require('../utils/notifications');
router.use(requireAuth);
router.get('/notifications', async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await notifications(pool));
});
router.use(workshop.router);

// POST /api/tickets: tao phieu moi
router.post('/', async (req, res) => {
  const body = req.body || {};
  const key = req.headers?.['idempotency-key'];
  if (key !== undefined && !/^[A-Za-z0-9_-]{16,64}$/.test(key)) {
    return res.status(400).json({ error: 'Idempotency-Key không hợp lệ' });
  }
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

    if (key) {
      // InnoDB serializes competing requests on the same account/key until commit.
      const hash = createHash('sha256')
        .update(JSON.stringify(Object.keys(body).sort().map(k => [k, body[k]]))).digest();
      await conn.execute(
        `INSERT INTO intake_requests (user_id,request_key,payload_hash) VALUES (?,?,?)
         ON DUPLICATE KEY UPDATE request_key=request_key`, [req.user.id, key, hash]);
      const [[saved]] = await conn.execute(
        `SELECT r.payload_hash, r.ticket_id, t.code FROM intake_requests r
         LEFT JOIN tickets t ON t.id=r.ticket_id
         WHERE r.user_id=? AND r.request_key=? FOR UPDATE`, [req.user.id, key]);
      if (!hash.equals(saved.payload_hash)) {
        await conn.rollback();
        return res.status(409).json({ error: 'Khóa đã dùng cho nội dung khác', reason: 'key_conflict' });
      }
      if (saved.ticket_id) {
        await conn.commit();
        return res.status(201).set('Idempotency-Replayed', 'true')
          .json({ id: saved.ticket_id, code: saved.code, status: 'received' });
      }
    }
    const extra = await workshop.intake(conn, body);
    const estimate = body.estimate == null ? null : workshop.quoteValues(body.estimate);
    const deposit = body.deposit ?? 0;
    if (!Number.isSafeInteger(deposit) || deposit < 0 || deposit > (estimate?.total ?? 0)) {
      throw Object.assign(new Error('Tiền cọc không được vượt tổng tiền.'), { status: 400 });
    }
    extra.deposit = deposit;
    if (extra.serial_no) {
      const [open] = await conn.execute(
        `SELECT id, code, status FROM tickets
         WHERE serial_no = ? AND status NOT IN ('delivered', 'cancelled')
         ORDER BY id DESC LIMIT 1`,
        [extra.serial_no]
      );
      const duplicate = open[0];
      if (duplicate && body.confirm_duplicate_id !== duplicate.id) {
        await conn.rollback();
        return res.status(409).json({ error: 'Thiết bị đang có phiếu mở', duplicate });
      }
    }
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

    await conn.query('UPDATE tickets SET ? WHERE id=?', [extra, ticketId]);
    if (estimate) {
      await conn.query('INSERT INTO ticket_estimates SET ?', [{ ticket_id: ticketId, ...estimate }]);
    }
    await conn.execute(
      `INSERT INTO ticket_history
         (ticket_id, from_status, to_status, note, is_internal, changed_by, photo)
       VALUES (?, NULL, 'received', 'Tiếp nhận máy', 0, ?, ?)`,
      [ticketId, req.user.id, workshop.photo(body.photo)]
    );

    if (key) {
      await conn.execute('UPDATE intake_requests SET ticket_id=? WHERE user_id=? AND request_key=?',
        [ticketId, req.user.id, key]);
    }
    await conn.commit();
    res.status(201).json({ id: ticketId, code, status: 'received' });
  } catch (err) {
    await conn.rollback();
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error('Loi tao phieu:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  } finally {
    conn.release();
  }
});

// GET /api/tickets?status=&q=&page=&limit=: danh sach, loc, tim kiem
const { deadlines, countDeadlines } = require('../utils/deadlines');
const OVERDUE = deadlines.overdue;
router.get('/deadlines', async (req, res) => {
  res.json(await countDeadlines(pool));
});
const PLAN = `assignee_id,urgent,DATE_FORMAT(due_date,'%Y-%m-%d') AS due_date,
  (SELECT username FROM users WHERE users.id=tickets.assignee_id) AS technician,
  (${OVERDUE}) AS overdue`;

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
    const choices = STATUSES.filter(s => grouped(s) === status || s === status);
    where.push('status IN (' + choices.map(() => '?').join(',') + ')');
    params.push(...choices);
  }
  if (req.query.assignee) {
    const who = req.query.assignee;
    if (who === 'none') where.push('assignee_id IS NULL');
    else {
      const uid = who === 'me' ? req.user.id : parseId(who);
      if (!uid) return res.sendStatus(400);
      where.push('assignee_id = ?');
      params.push(uid);
    }
  }
  if (req.query.due) {
    const due = req.query.due;
    if (typeof due !== 'string' || !Object.hasOwn(deadlines, due)) return res.sendStatus(400);
    where.push(deadlines[due]);
  } else if (req.query.overdue === '1') where.push(OVERDUE);
  if (q) {
    // Escape % va _ de nguoi dung khong tu y dung ky tu dai dien
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    where.push('(code LIKE ? OR customer_name LIKE ? OR serial_no LIKE ?)');
    params.push(like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  try {
    // Dung pool.query vi LIMIT/OFFSET khong hop voi prepared statement
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM tickets ${whereSql}`,
      params
    );
    const [items] = await pool.query(
      `SELECT ${PLAN}, id, code, customer_name, device_type, status, created_at, updated_at
         FROM tickets ${whereSql}
        ORDER BY ${req.query.due ? 'due_date ASC,' : ''} urgent DESC, created_at DESC, id DESC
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
      `SELECT ${PLAN},brand,model,serial_no,color,accessories,condition_text,deposit, id, code, customer_name, customer_phone, device_type,
              issue_description, status, created_at, updated_at
         FROM tickets WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Khong tim thay phieu' });
    }
    const [history] = await pool.execute(
      `SELECT h.id, h.kind, h.photo IS NOT NULL AS has_photo, h.from_status, h.to_status, h.note, h.is_internal,
              h.changed_at, u.username AS changed_by, p.total, p.deposit, p.cash, p.transfer
         FROM ticket_history h
         JOIN users u ON u.id = h.changed_by
         LEFT JOIN delivery_payments p ON p.history_id=h.id
        WHERE h.ticket_id = ?
        ORDER BY h.changed_at, h.id`,
      [id]
    );
    const [quotes] = await pool.execute(
      'SELECT * FROM quotes WHERE ticket_id=? ORDER BY id DESC', [id]);
    const [[estimate]] = await pool.execute(
      'SELECT items, discount, total FROM ticket_estimates WHERE ticket_id=?', [id]);
    rows[0].estimate = estimate || null;
    rows[0].revision = history.reduce((max, h) => Math.max(max, h.id), 0);
    const last = history.findLast(h => h.kind === 'status' && h.to_status === 'delivered');
    if (last?.total != null) {
      const { total, deposit, cash, transfer, changed_at, changed_by: username } = last;
      rows[0][rows[0].status === 'delivered' ? 'payment' : 'previous_payment'] =
        { total, deposit, cash, transfer, changed_at, username };
    }
    // allowed_next: cac trang thai duoc phep chuyen toi, de giao dien chi hien nut hop le
    res.json({
      ticket: { ...rows[0], warranty: rows[0].status === 'cancelled' ? null : await inventory.warranty(id) }, quotes,
      usage: await inventory.usage(id, req.user.role === 'owner'),
      history: timeline(history, quotes),
      allowed_next: nextStatuses(rows[0].status, req.user.role),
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
      'SELECT status,deposit FROM tickets WHERE id = ? FOR UPDATE',
      [id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Khong tim thay phieu' });
    }

    const current = rows[0].status;
    if (req.body.revision != null || current === 'delivered' || status === 'delivered') {
      const [[{ revision }]] = await conn.execute('SELECT MAX(id) AS revision FROM ticket_history WHERE ticket_id=?', [id]);
      if (req.body.revision !== revision) {
        await conn.rollback();
        return res.status(409).json({ error: 'Phiếu vừa thay đổi. Kiểm tra lại trước khi lưu.' });
      }
    }
    if (current === 'delivered' && req.user.role !== 'owner') {
      await conn.rollback();
      return res.status(403).json({ error: 'Chỉ chủ tiệm được mở lại phiếu đã giao.' });
    }
    if (!nextStatuses(current, req.user.role).includes(status) ||
        (req.body.from !== undefined && req.body.from !== current)) {
      await conn.rollback();
      return res
        .status(409)
        .json({ error: 'Khong the chuyen trang thai nay', from: current, to: status });
    }

    const [[latest]] = await conn.execute('SELECT id,total,decision FROM quotes WHERE ticket_id=? ORDER BY id DESC LIMIT 1', [id]);
    let payment;
    if (status === 'delivered') {
      const [[estimate]] = await conn.execute('SELECT total FROM ticket_estimates WHERE ticket_id=?', [id]);
      const total = latest ? latest.total : estimate?.total;
      const { cash, transfer, confirmed, quote_id } = req.body.payment || {};
      const deposit = rows[0].deposit;
      if (total == null || (latest && !['pending','approved'].includes(latest.decision)) ||
          quote_id !== (latest?.id ?? null) || req.body.from !== current ||
          req.body.payment?.total !== total || req.body.payment?.deposit !== deposit) {
        await conn.rollback();
        return res.status(409).json({ error: 'Cần kiểm tra lại giá và tiền cọc trước khi giao máy.' });
      }
      if (confirmed !== true || ![cash,transfer].every(n => Number.isSafeInteger(n) && n >= 0) ||
          cash + transfer !== total - deposit) {
        await conn.rollback();
        return res.status(400).json({ error: 'Cần xác nhận đã thu đủ số tiền còn lại.' });
      }
      if (latest?.decision === 'pending') {
        await conn.execute("UPDATE quotes SET decision='approved',decided_by=?,decided_at=UTC_TIMESTAMP() WHERE id=?", [req.user.id,latest.id]);
      }
      payment = { total, deposit, cash, transfer };
    }
    if (status === 'cancelled' && latest?.decision === 'pending') {
      await conn.execute("UPDATE quotes SET decision='superseded' WHERE id=?", [latest.id]);
    }
    await conn.execute('UPDATE tickets SET status = ? WHERE id = ?', [status, id]);
    const [event] = await conn.execute(
      `INSERT INTO ticket_history
         (ticket_id, from_status, to_status, note, is_internal, changed_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, current, status, cleanNote, isInternal === true ? 1 : 0, req.user.id]
    );
    if (payment) await conn.query('INSERT INTO delivery_payments SET ?', [{ history_id: event.insertId, ...payment }]);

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
