const router = require('express').Router();
const pool = require('../db/pool');
const { cleanString, parseId } = require('../utils/validate');

function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}

function photo(value) {
  if (!value) return null;
  check(typeof value === 'string' && value.startsWith('data:image/jpeg;base64,'), 'Ảnh JPEG không hợp lệ');
  const buffer = Buffer.from(value.slice(23), 'base64');
  check(buffer.length <= 600000 && buffer[0] === 255 && buffer[1] === 216 &&
    buffer.at(-2) === 255 && buffer.at(-1) === 217, 'Ảnh quá lớn hoặc không đúng định dạng');
  return buffer;
}

async function planning(conn, body) {
  const due = body.due_date || null;
  const id = body.assignee_id ? parseId(body.assignee_id) : null;
  if (due) {
    const date = new Date(due);
    check(/^\d{4}-\d{2}-\d{2}$/.test(due) && date.getUTCFullYear() >= 1000 &&
      date.toISOString().slice(0, 10) === due, 'Ngày hẹn không hợp lệ');
  }
  if (body.assignee_id) {
    check(id, 'Chọn người phụ trách');
    const [users] = await conn.execute('SELECT id FROM users WHERE id=? AND is_active=1 FOR SHARE', [id]);
    check(users.length, 'Người phụ trách không còn hoạt động');
  }
  return { assignee_id: id, due_date: due, urgent: body.urgent === true ? 1 : 0 };
}

async function intake(conn, body) {
  const fields = await planning(conn, body);
  for (const [name, max] of Object.entries({
    brand: 80, model: 100, serial_no: 100, color: 50, accessories: 500, condition_text: 1000,
  })) {
    fields[name] = cleanString(body[name], max);
    check(!body[name] || fields[name] || String(body[name]).trim() === '', 'Thông tin thiết bị không hợp lệ');
  }
  return fields;
}

const money = n => Number.isSafeInteger(n) && n >= 0 && n <= 999999999999;
function quoteValues(body) {
  const { items, discount = 0 } = body;
  check(Array.isArray(items) && items.length && items.length <= 30, 'Cần từ 1 đến 30 hạng mục');
  let total = 0;
  const lines = items.map(item => {
    const label = cleanString(item?.label, 150);
    check(label && money(item.price) && Number.isInteger(item.qty) && item.qty >= 1 &&
      item.qty <= 999, 'Kiểm tra hạng mục, số lượng và đơn giá');
    total += item.qty * item.price;
    return { label, qty: item.qty, price: item.price };
  });
  check(money(total) && money(discount) && discount <= total, 'Tổng tiền hoặc giảm giá không hợp lệ');
  return { items: JSON.stringify(lines), total: total - discount, discount };
}

router.get('/team', async (req, res) => {
  const [users] = await pool.query('SELECT id,username FROM users WHERE is_active=1 ORDER BY username');
  res.json(users);
});

// Derive profiles from intake snapshots so old tickets also appear.
router.post('/customers/search', async (req, res) => {
  const term = cleanString(req.body?.q, 100) || '';
  const offset = Math.max(0, parseInt(req.body?.offset, 10) || 0);
  const [customers] = await pool.query(
    `SELECT MIN(id) id, customer_name, customer_phone, COUNT(*) visits, MAX(created_at) last_visit
     FROM tickets WHERE LOCATE(?,customer_phone) OR LOCATE(?,customer_name)
       OR (customer_phone, customer_name) IN (SELECT customer_phone,customer_name FROM tickets WHERE LOCATE(?,serial_no))
     GROUP BY customer_phone,customer_name ORDER BY last_visit DESC,id DESC LIMIT 21 OFFSET ?`,
    [term,term,term,offset]);
  res.json(customers);
});

router.get('/customers/:id', async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT t.id,t.code,t.customer_name,t.customer_phone,t.device_type,t.brand,t.model,t.color,
      t.serial_no,t.status,t.created_at,t.deposit,
      (SELECT total FROM quotes WHERE ticket_id=t.id AND decision='approved' ORDER BY id DESC LIMIT 1) approved
     FROM tickets t JOIN tickets base ON base.customer_phone=t.customer_phone
       AND base.customer_name=t.customer_name WHERE base.id=? ORDER BY t.id DESC`,
    [parseId(req.params.id) || 0]);
  res.json(rows);
});

router.get('/:id/photos/:history', async (req, res) => {
  const [[row]] = await pool.execute('SELECT photo FROM ticket_history WHERE ticket_id=? AND id=?',
    [parseId(req.params.id) || 0, parseId(req.params.history) || 0]);
  if (!row?.photo) return res.sendStatus(404);
  res.set('Cache-Control','private, no-store').type('jpeg').send(row.photo);
});

function change(handler, allowDelivered = false) {
  return async (req, res) => {
    const conn = await pool.getConnection();
    try {
      const id = parseId(req.params.id);
      check(id, 'Mã phiếu không hợp lệ');
      await conn.beginTransaction();
      const [[ticket]] = await conn.execute(
        'SELECT id,status,assignee_id,deposit FROM tickets WHERE id=? FOR UPDATE', [id]);
      check(ticket, 'Không tìm thấy phiếu', 404);
      check(ticket.status !== 'delivered' || allowDelivered, 'Chủ tiệm cần mở lại phiếu trước khi sửa.', 409);
      const event = await handler(conn, ticket, req.body || {}, req.user.id);
      const next = event.status || ticket.status;
      await conn.execute('UPDATE tickets SET status=?, updated_at=UTC_TIMESTAMP() WHERE id=?', [next,id]);
      await conn.execute(
        `INSERT INTO ticket_history(ticket_id,kind,from_status,to_status,note,is_internal,changed_by,photo)
         VALUES (?,?,?,?,?,?,?,?)`, [id,event.kind,ticket.status,next,event.note,event.internal ? 1 : 0,
          req.user.id,event.photo || null]);
      await conn.commit();
      res.json({ id, status: next });
    } catch (err) {
      await conn.rollback();
      if (err.status) return res.status(err.status).json({ error: err.message });
      console.error('Workshop update failed', err.code);
      res.status(500).json({ error: 'Không lưu được thay đổi' });
    } finally {
      conn.release();
    }
  };
}

router.post('/:id/notes', change(async (conn, ticket, body) => {
  const note = cleanString(body.note, 1000);
  check(note, 'Nhập ghi chú tối đa 1000 ký tự');
  return { kind: 'note', note, internal: body.is_internal !== false, photo: photo(body.photo) };
}, true));

router.patch('/:id/plan', change(async (conn, ticket, body) => {
  check(!['delivered','cancelled'].includes(ticket.status), 'Phiếu đã kết thúc', 409);
  const plan = await planning(conn, body);
  const [people] = await conn.execute('SELECT id,username FROM users WHERE id IN (?,?)',
    [ticket.assignee_id,plan.assignee_id]);
  const who = id => people.find(u => u.id === id)?.username || 'Chưa phân công';
  await conn.query('UPDATE tickets SET ? WHERE id=?', [plan,ticket.id]);
  const note = [who(ticket.assignee_id) + ' → ' + who(plan.assignee_id),
    plan.due_date || 'Chưa hẹn', plan.urgent ? 'Gấp' : 'Thường'].join(' · ');
  return { kind: 'plan', note, internal: true };
}));

router.post('/:id/refund', change(async (conn, ticket, body) => {
  check(ticket.status === 'cancelled' && ticket.deposit > 0 && body.amount === ticket.deposit,
    'Kiểm tra lại tiền cọc cần hoàn.', 409);
  await conn.execute('UPDATE tickets SET deposit=0 WHERE id=?', [ticket.id]);
  return { kind: 'note', internal: true, note: 'Đã hoàn cọc ' + ticket.deposit + ' đ' };
}));

router.post('/:id/quotes', change(async (conn, ticket, body, user) => {
  check(ticket.status !== 'cancelled', 'Mở lại phiếu trước khi sửa giá', 409);
  const values = quoteValues(body);
  check(values.total >= ticket.deposit, 'Báo giá thấp hơn tiền cọc đã nhận');
  const [[previous]] = await conn.execute('SELECT id FROM quotes WHERE ticket_id=? ORDER BY id DESC LIMIT 1',[ticket.id]);
  check((previous?.id || 0) === body.previous, 'Báo giá đã thay đổi, hãy tải lại phiếu', 409);
  await conn.execute("UPDATE quotes SET decision='superseded' WHERE ticket_id=? AND decision='pending'", [ticket.id]);
  const [result] = await conn.query('INSERT INTO quotes SET ?', [{ ...values, ticket_id: ticket.id, created_by: user }]);
  if (body.counter_approved === true) {
    await conn.execute("UPDATE quotes SET decision='approved',decided_by=?,decided_at=UTC_TIMESTAMP() WHERE id=?", [user,result.insertId]);
    return { kind: 'quote', note: 'Khách duyệt tại quầy #' + result.insertId + ' · ' + values.total + ' đ', internal: true };
  }
  return { kind: 'quote',
    note: 'Lập báo giá #' + result.insertId + ' · ' + values.total + ' đ', internal: true };
}));

router.post('/:id/decision', change(async (conn, ticket, body, user) => {
  check(ticket.status !== 'cancelled', 'Phiếu không còn chờ duyệt', 409);
  check(['approved','rejected'].includes(body.decision), 'Chọn quyết định của khách');
  const approved = body.decision === 'approved';
  const [[quote]] = await conn.execute("SELECT id,total FROM quotes WHERE ticket_id=? AND decision='pending'", [ticket.id]);
  check(quote && quote.id === body.quote_id, 'Báo giá đã thay đổi', 409);
  if (approved) {
    check(money(body.deposit) && body.deposit <= quote.total && body.deposit >= ticket.deposit,
      'Tiền cọc phải từ mức đã nhận đến tổng báo giá');
    await conn.execute('UPDATE tickets SET deposit=? WHERE id=?', [body.deposit,ticket.id]);
  }
  await conn.execute('UPDATE quotes SET decision=?,decided_by=?,decided_at=UTC_TIMESTAMP() WHERE id=?',
    [body.decision,user,quote.id]);
  return { kind: approved ? 'quote' : 'status', status: approved ? (ticket.status === 'awaiting_approval' ? 'checking' : ticket.status) : 'cancelled',
    note: (approved ? 'Khách đồng ý' : 'Khách từ chối') + ' báo giá #' + quote.id, internal: true };
}));

require('./inventory').register(router, change);
module.exports = { router, intake, photo, quoteValues };
