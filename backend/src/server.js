const path = require('path');

// Nap .env o thu muc goc du an, phai chay truoc khi require cac module khac
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const express = require('express');
const cookieParser = require('cookie-parser');
const pool = require('./db/pool');
const authRoutes = require('./routes/auth');
const ticketRoutes = require('./routes/tickets');
const trackRoutes = require('./routes/track');
const userRoutes = require('./routes/users');
const statsRoutes = require('./routes/stats');

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error('SESSION_SECRET thieu hoac qua ngan (can it nhat 32 ky tu)');
  process.exit(1);
}

const app = express();

// Khi chay sau Nginx, lay dung dia chi IP that cho rate limit
app.set('trust proxy', 1);

app.use('/api/tickets', express.json({ limit: '900kb' }));
app.use(express.json());
app.use(cookieParser());

// Kiem tra server va database con song
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    console.error('Loi ket noi database:', err.message);
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

app.use('/api', authRoutes);
app.use('/api/tickets', ticketRoutes);
// Chi chu tiem (owner)
app.use('/api/users', userRoutes);
app.use('/api/stats', statsRoutes);
// Cong khai, khong can dang nhap, co gioi han tan suat
app.use('/api/track', trackRoutes);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Backend dang chay tai http://localhost:${PORT}`);
});