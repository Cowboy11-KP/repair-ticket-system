const pool = require('../db/pool');
const { requireRole } = require('../middleware/auth');
const { cleanString, parseId } = require('../utils/validate');

const valid = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
function reject(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

async function receive(conn, body, actor) {
  const name = cleanString(body.name, 120);
  const { quantity, unit_cost } = body;
  if (!name || !quantity || !valid(quantity, 10000) || !valid(unit_cost, 999999999))
    reject('Kiểm tra tên linh kiện, số lượng và đơn giá.');
  const [lot] = await conn.execute(
    'INSERT INTO part_lots(name,unit_cost,available) VALUES (?,?,?)', [name, unit_cost, quantity]);
  await conn.execute('INSERT INTO part_moves(lot_id,delta,actor) VALUES (?,?,?)',
    [lot.insertId, quantity, actor]);
  return lot.insertId;
}

async function move(conn, ticket, body, actor) {
  const { lot_id, quantity, operation } = body;
  const returning = operation === 'return';
  if ((!returning && operation !== 'issue') || !parseId(lot_id) || !quantity || !valid(quantity, 10000))
    reject('Chọn lô và số lượng hợp lệ.');
  if (!returning && ['cancelled', 'delivered'].includes(ticket.status))
    reject('Phiếu đã kết thúc, không thể xuất thêm.', 409);
  const [[lot]] = await conn.execute('SELECT name,available FROM part_lots WHERE id=? FOR UPDATE', [lot_id]);
  if (!lot) reject('Không tìm thấy lô linh kiện.', 404);
  if (returning) {
    const [[row]] = await conn.execute(
      'SELECT COALESCE(-SUM(delta),0) AS used FROM part_moves WHERE ticket_id=? AND lot_id=?',
      [ticket.id, lot_id]);
    if (quantity > Number(row.used)) reject('Số hoàn vượt quá số đã xuất cho phiếu.', 409);
  } else if (quantity > lot.available) reject('Không đủ tồn kho. Vui lòng tải lại.', 409);
  const delta = returning ? quantity : -quantity;
  await conn.execute('UPDATE part_lots SET available=? WHERE id=?', [lot.available + delta, lot_id]);
  await conn.execute('INSERT INTO part_moves(lot_id,ticket_id,delta,actor) VALUES (?,?,?,?)',
    [lot_id, ticket.id, delta, actor]);
  return { kind: 'note', internal: true,
    note: `${returning ? 'Hoàn' : 'Xuất'} ${quantity} × ${lot.name} · Lô #${lot_id}` };
}

async function terms(conn, ticket, body) {
  const { warranty_days, other_cost } = body;
  if (!valid(warranty_days, 3650) || !valid(other_cost, 999999999999))
    reject('Kiểm tra số ngày bảo hành và chi phí.');
  if (ticket.status === 'cancelled' && warranty_days) reject('Phiếu đã hủy không được bảo hành.');
  await conn.execute(
    `INSERT INTO repair_terms(ticket_id,warranty_days,other_cost) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE warranty_days=?,other_cost=?`,
    [ticket.id, warranty_days, other_cost, warranty_days, other_cost]);
  return { kind: 'note', internal: true, note: `Cập nhật chi phí và bảo hành ${warranty_days} ngày` };
}

async function warranty(id) {
  const [[row]] = await pool.execute(
    `SELECT r.warranty_days AS days,
       DATE_FORMAT(DATE_ADD(DATE(h.changed_at + INTERVAL 7 HOUR), INTERVAL r.warranty_days DAY), '%Y-%m-%d') AS until_date
     FROM repair_terms r JOIN tickets t ON t.id=r.ticket_id
     LEFT JOIN ticket_history h ON h.ticket_id=r.ticket_id AND t.status='delivered'
       AND h.kind='status' AND h.to_status='delivered'
     WHERE r.ticket_id=? AND r.warranty_days>0 ORDER BY h.id DESC LIMIT 1`, [id]);
  if (!row) return null;
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  return { ...row, active: !!row.until_date && row.until_date >= today };
}

async function usage(id, owner) {
  const [parts] = await pool.execute(
    `SELECT l.id,l.name, CAST(-SUM(m.delta) AS SIGNED) AS qty ${owner ? ',l.unit_cost' : ''}
     FROM part_moves m JOIN part_lots l ON l.id=m.lot_id
     WHERE m.ticket_id=? GROUP BY l.id HAVING SUM(m.delta)<0`, [id]);
  if (!owner) return { parts };
  const [[row]] = await pool.execute('SELECT other_cost FROM repair_terms WHERE ticket_id=?', [id]);
  return { parts, other_cost: row?.other_cost ?? 0 };
}

function register(router, change) {
  const owner = requireRole('owner');
  router.post('/:id/parts', change(move));
  router.post('/:id/terms', owner, change(terms));
  router.post('/inventory', owner, async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const id = await receive(conn, req.body || {}, req.user.id);
      await conn.commit();
      res.status(201).json({ id });
    } catch (err) {
      await conn.rollback();
      res.status(err.status || 500).json({ error: err.status ? err.message : 'Không nhập được kho.' });
    } finally {
      conn.release();
    }
  });
  router.get('/inventory', async (req, res) => {
    const cost = req.user.role === 'owner' ? ',unit_cost' : '';
    const [lots] = await pool.query(
      `SELECT id,name,available,received_at${cost} FROM part_lots ORDER BY name,id`);
    res.json(lots);
  });
  router.get('/inventory/moves', async (req, res) => {
    const before = parseId(req.query.before) || 4294967296;
    const lot = parseId(req.query.lot);
    const [rows] = await pool.execute(
      `SELECT m.id,m.lot_id,m.ticket_id,m.created_at,m.delta,l.name,t.code,u.username
       FROM part_moves m JOIN part_lots l ON l.id=m.lot_id
       JOIN users u ON u.id=m.actor LEFT JOIN tickets t ON t.id=m.ticket_id
       WHERE m.id < ? ${lot ? 'AND m.lot_id=?' : ''} ORDER BY m.id DESC LIMIT 30`,
      lot ? [before, lot] : [before]);
    res.json(rows);
  });
}

module.exports = { register, warranty, usage, receive, move, terms };
