const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const TOKEN_TTL_HOURS = 8;

// Hash gia dung de so sanh khi khong tim thay user,
// de thoi gian phan hoi khong lo ten dang nhap co ton tai hay khong
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

// Toi da 10 lan dang nhap moi 15 phut cho moi dia chi IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Thu qua nhieu lan, vui long thu lai sau' },
});

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};

router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Thieu ten dang nhap hoac mat khau' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, username, password_hash, role, session_version FROM users WHERE username = ? AND is_active = 1',
      [username]
    );
    const user = rows[0];

    const ok = await bcrypt.compare(
      password,
      user ? user.password_hash : DUMMY_HASH
    );
    if (!user || !ok) {
      return res
        .status(401)
        .json({ error: 'Sai ten dang nhap hoac mat khau' });
    }

    const token = jwt.sign(
      { username: user.username, role: user.role, version: user.session_version },
      process.env.SESSION_SECRET,
      {
        subject: String(user.id),
        expiresIn: `${TOKEN_TTL_HOURS}h`,
        algorithm: 'HS256',
      }
    );

    res.cookie('token', token, {
      ...cookieOptions,
      maxAge: TOKEN_TTL_HOURS * 60 * 60 * 1000,
    });
    res.json({ username: user.username, role: user.role });
  } catch (err) {
    console.error('Loi dang nhap:', err.message);
    res.status(500).json({ error: 'Loi may chu' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('token', cookieOptions);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ username: req.user.username, role: req.user.role });
});

module.exports = router;