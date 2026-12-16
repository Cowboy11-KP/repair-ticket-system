const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { resolve } = require('node:path');
const mysql = require('mysql2/promise');

// Opt in with RUN_INVENTORY_DB=1. Never connect to the application's database.
test('MySQL inventory, warranty and delivered margins', { skip: process.env.RUN_INVENTORY_DB !== '1' }, async t => {
  const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
  const password = randomUUID();
  const id = docker('run', '--rm', '-d', '-p', '127.0.0.1::3306',
    '-e', 'MYSQL_ROOT_PASSWORD=' + randomUUID(), '-e', 'MYSQL_DATABASE=repairdesk',
    '-e', 'MYSQL_USER=qa', '-e', 'MYSQL_PASSWORD=' + password, 'mysql:8.4');
  let pool, conn;
  t.after(async () => {
    try {
      await pool?.end();
      await conn?.end();
    } finally { docker('stop', id); }
  });
  const port = Number(docker('port', id, '3306/tcp').split(':').pop());
  const options = { host: '127.0.0.1', port, user: 'qa', password, multipleStatements: true,
    allowPublicKeyRetrieval: true };
  for (let i = 0; i < 60; i++) {
    try {
      conn = await mysql.createConnection(options);
      break;
    } catch (err) {
      if (i === 20 || i === 59) console.log(port, err.code, err.message);
      await new Promise(done => setTimeout(done, 1000));
    }
  }
  assert.ok(conn, 'MySQL did not start');
  for (const file of ['schema.sql', 'upgrade-v16.sql', 'upgrade-v16.sql']) {
    await conn.query(readFileSync(resolve(__dirname, '../../db', file), 'utf8'));
  }
  Object.assign(process.env, { DB_HOST: options.host, DB_PORT: String(port), DB_USER: options.user,
    DB_PASSWORD: password, DB_NAME: 'repairdesk', DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'true' });
  pool = require('../src/db/pool');
  const { receive, move, terms, usage, warranty } = require('../src/routes/inventory');
  await conn.query(`INSERT INTO users(username,password_hash,role) VALUES ('tester','unused','owner');
    INSERT INTO tickets(code,customer_name,customer_phone,phone_last4,device_type,issue_description,created_by)
      VALUES ('RT-ABCDEFGH','Test','0900000000','0000','PC','Test',1);
    INSERT INTO quotes(ticket_id,items,discount,total,decision,created_by) VALUES(1,'[]',0,500,'approved',1)`);
  const lot_id = await receive(conn, { name: 'RAM', quantity: 2, unit_cost: 100 }, 1);
  const ticket = { id: 1, status: 'repairing' };
  const issue = { lot_id, operation: 'issue', quantity: 2 };
  async function transact() {
    const c = await pool.getConnection();
    try {
      await c.beginTransaction();
      await move(c, ticket, issue, 1);
      await c.commit();
    } catch (err) {
      await c.rollback();
      throw err;
    } finally { c.release(); }
  }
  const results = await Promise.allSettled([transact(), transact()]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(results.find(r => r.status === 'rejected').reason.status, 409);
  await move(conn, ticket, { lot_id, operation: 'return', quantity: 1 }, 1);
  await assert.rejects(move(conn, ticket, { ...issue, operation: 'return' }, 1), { status: 409 });
  assert.equal((await usage(1, false)).parts[0].unit_cost, undefined);
  assert.equal((await usage(1, true)).parts[0].qty, 1);
  await terms(conn, ticket, { warranty_days: 30, other_cost: 50 });
  assert.equal((await warranty(1)).until_date, null);
  await conn.query(`UPDATE tickets SET status='delivered' WHERE id=1;
    INSERT INTO ticket_history(ticket_id,to_status,changed_by) VALUES(1,'delivered',1)`);
  assert.equal((await warranty(1)).active, true);
  const stats = require('../src/routes/stats');
  const route = stats.stack.find(layer => layer.route).route.stack[0].handle;
  let report;
  await route({}, { json(data) { report = data; } });
  assert.equal(report.per_week.at(-1).profit, 350);
  const [[stock]] = await conn.query('SELECT available FROM part_lots');
  assert.equal(stock.available, 1);
});
