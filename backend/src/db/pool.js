const mysql = require('mysql2/promise');

// Doc cau hinh tu bien moi truong, khong viet cung mat khau trong code
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // Database luu gio UTC. Mac dinh mysql2 doc DATETIME nhu gio dia phuong cua may chay Node,
  // neu may o mui gio +7 thi moi gio bi lech 7 tieng. 'Z' ep doc theo UTC.
  timezone: 'Z',
  // MySQL 8.4 dung caching_sha2_password. Khi khong co TLS, driver can co
  // co nay moi lay duoc khoa RSA. Chi bat khi ket noi noi bo (local, mang Docker).
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
});

module.exports = pool;