const path = require('path');

// Nap .env o thu muc goc du an, phai chay truoc khi require pool
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const express = require('express');
const pool = require('./db/pool');

const app = express();
app.use(express.json());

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

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
    console.log(`Backend dang chay tai http://localhost:${PORT}`);
});