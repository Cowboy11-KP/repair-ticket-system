const mysql = require('mysql2/promise');

// Doc cau hinh tu bien moi truong, khong viet cung mat khau trong code
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
});

module.exports = pool;