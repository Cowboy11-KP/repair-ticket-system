const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db/pool');
const { requireAuth, requireRole } = require('../middleware/auth');
const { parseId, isValidUsername, isValidPassword } = require('../utils/validate');

const router = express.Router();

const BCRYPT_ROUNDS = 12;

// Chi chu tiem (owner) duoc quan ly tai khoan
router.use(requireAuth, requireRole('owner'));

const changeLimit = require('express-rate-limit')({
  windowMs: 15 * 60 * 1000, limit: 10,
  keyGenerator: req => String(req.user.id),
  message: { error: 'Vui lòng thử lại sau 15 phút' },
});

router.patch('/me/password', changeLimit, async (req, res) => {
  const { current, password } = req.body || {};
  if (!isValidPassword(password) || typeof current !== 'string' || current === password) {
    return res.status(400).json({ error: 'Chọn mật khẩu khác, ít nhất 10 ký tự và tối đa 72 byte' });
  }
  const [[account]] = await pool.execute(
    'SELECT password_hash, session_version FROM users WHERE id=? AND is_active=1', [req.user.id]);
  if (!account || !(await bcrypt.compare(current, account.password_hash))) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng' });
  }
  const [result] = await pool.execute(
    'UPDATE users SET password_hash=?, session_version=session_version+1 WHERE id=? AND session_version=? AND is_active=1',
    [await bcrypt.hash(password, BCRYPT_ROUNDS), req.user.id, account.session_version]);
  if (!result.affectedRows) return res.status(409).json({ error: 'Tài khoản đã thay đổi, hãy đăng nhập lại' });
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  res.json({ updated: true });
});

// GET /api/users: danh sach tai khoan (khong bao gio tra ve password_hash)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, username, role, is_active, created_at
         FROM users
        ORDER BY role DESC, username`
    );
    res.json(rows);
  } catch (err) {
    console.error('Loi lay danh sach tai khoan:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

// POST /api/users: tao tai khoan nhan vien. Tai khoan owner chi tao bang script.
router.post('/', async (req, res) => {
  const { username, password } = req.body || {};
  if (!isValidUsername(username) || !isValidPassword(password)) {
    return res.status(400).json({ error: 'Du lieu tai khoan khong hop le' });
  }

  try {
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const [result] = await pool.execute(
      'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
      [username, hash, 'staff']
    );
    res.status(201).json({ id: result.insertId, username, role: 'staff' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ten dang nhap da ton tai' });
    }
    console.error('Loi tao tai khoan:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

// PATCH /api/users/:id: khoa, mo khoa hoac dat lai mat khau cho nhan vien.
// Chi ap dung voi tai khoan staff, nen owner khong the tu khoa chinh minh.
router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Ma tai khoan khong hop le' });

  const { is_active: isActive, password } = req.body || {};
  if (isActive === undefined && password === undefined) {
    return res.status(400).json({ error: 'Khong co gi de cap nhat' });
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'Gia tri is_active khong hop le' });
  }
  if (password !== undefined && !isValidPassword(password)) {
    return res.status(400).json({ error: 'Mat khau khong hop le' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, role FROM users WHERE id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Khong tim thay tai khoan' });
    }
    if (rows[0].role !== 'staff') {
      return res
        .status(403)
        .json({ error: 'Chi quan ly duoc tai khoan nhan vien' });
    }

    const sets = [];
    const params = [];
    if (isActive !== undefined) {
      sets.push('is_active = ?');
      params.push(isActive ? 1 : 0);
    }
    if (password !== undefined) {
      sets.push('password_hash = ?');
      params.push(await bcrypt.hash(password, BCRYPT_ROUNDS));
    }

    if (password !== undefined || isActive === false) sets.push('session_version = session_version + 1');
    await pool.execute(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [
      ...params,
      id,
    ]);
    res.json({ id, updated: true });
  } catch (err) {
    console.error('Loi cap nhat tai khoan:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

module.exports = router;