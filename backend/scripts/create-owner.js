// Tao tai khoan chu tiem (owner) dau tien.
// Chay tu thu muc backend: node scripts/create-owner.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const readline = require('readline');
const bcrypt = require('bcrypt');
const pool = require('../src/db/pool');

const BCRYPT_ROUNDS = 12;

// Hoi tu ban phim. hidden = true thi khong hien ky tu khi go
function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl._writeToOutput = (str) => {
      if (hidden && !str.includes(question)) return;
      rl.output.write(str);
    };
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) console.log();
      resolve(answer);
    });
  });
}

async function main() {
  const username = (await ask('Ten dang nhap: ')).trim();
  if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(username)) {
    throw new Error('Ten dang nhap 3-50 ky tu, chi gom chu, so, _ . -');
  }

  const password = await ask('Mat khau (it nhat 10 ky tu): ', { hidden: true });
  if (password.length < 10) {
    throw new Error('Mat khau can it nhat 10 ky tu');
  }
  const confirm = await ask('Nhap lai mat khau: ', { hidden: true });
  if (password !== confirm) {
    throw new Error('Hai lan nhap mat khau khong khop');
  }

  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE username = ?',
    [username]
  );
  if (existing.length > 0) {
    throw new Error('Ten dang nhap da ton tai');
  }

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await pool.execute(
    'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
    [username, hash, 'owner']
  );
  console.log(`Da tao tai khoan chu tiem: ${username}`);
}

main()
  .catch((err) => {
    console.error('Loi:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());