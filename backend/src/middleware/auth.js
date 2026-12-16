const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// Yeu cau da dang nhap. Kiem tra ca tai khoan con hoat dong trong database,
// de khi chu tiem khoa tai khoan thi co hieu luc ngay.
async function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: 'Chua dang nhap' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.SESSION_SECRET, {
      algorithms: ['HS256'],
    });
  } catch (err) {
    return res.status(401).json({ error: 'Phien dang nhap khong hop le' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, username, role FROM users WHERE id = ? AND is_active = 1 AND session_version = ?',
      [payload.sub, payload.version ?? 0]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Phiên đã hết hạn, vui lòng đăng nhập lại' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    console.error('Loi kiem tra dang nhap:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
}

// Gioi han theo vai tro, vi du requireRole('owner')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Khong du quyen' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };