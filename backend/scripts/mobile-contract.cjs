// Opt-in cross-client test. Never start server.js or load .env.
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { once } = require('node:events');
const path = require('node:path');
const pool = require('../src/db/pool');

test('Dart intake is visible via the React ticket service', async t => {
  process.env.SESSION_SECRET = require('node:crypto').randomUUID();
  const user = { id: 7, username: 'demo', role: 'staff', session_version: 0,
    password_hash: require('bcrypt').hashSync('fixture', 4) };
  const rows = [];
  t.mock.method(pool, 'execute', async (sql, args) => {
    assert.match(sql, /FROM users/);
    const valid = sql.includes('password_hash') ? args[0] === user.username
      : Number(args[0]) === user.id && args[1] === user.session_version;
    return [valid ? [user] : []];
  });
  t.mock.method(pool, 'getConnection', async () => {
    let pending;
    return {
      async beginTransaction() {}, async rollback() {}, release() {},
      async query(sql) { assert.match(sql, /UPDATE tickets/); },
      async execute(sql, args) {
        if (sql.includes('INSERT INTO intake_requests')) {
          assert.match(args[1], /^[A-Za-z0-9_-]{32}$/);
          this.hash = args[2];
          return;
        }
        if (sql.includes('FROM intake_requests')) return [[{ payload_hash: this.hash }]];
        if (sql.includes('UPDATE intake_requests')) return;
        if (sql.includes('INSERT INTO tickets')) {
          const [code, customer_name, phone, , device_type, issue, creator] = args;
          assert.deepEqual([customer_name, phone, device_type, issue, creator],
            ['Khách thử', '0900000000', 'Laptop', 'Mất nguồn', user.id]);
          pending = { id: 42, code, customer_name, device_type, status: 'received' };
          return [{ insertId: pending.id }];
        }
        assert.match(sql, /INSERT INTO ticket_history/);
        assert.equal(args[0], pending.id);
      },
      async commit() { rows.push(pending); },
    };
  });
  t.mock.method(pool, 'query', async (sql, args) => {
    assert.match(sql, /code LIKE/);
    const matches = rows.filter(row => args[0] === '%' + row.code + '%');
    return [sql.startsWith('SELECT COUNT') ? [{ total: matches.length }] : matches];
  });
  const app = express();
  app.use(express.json(), require('cookie-parser')());
  app.use('/api', require('../src/routes/auth'));
  app.use('/api/tickets', require('../src/routes/tickets'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const { stdout } = await promisify(execFile)(process.env.DART_EXE || 'dart',
    [path.resolve(__dirname, '../../mobile/tool/intake.dart'), origin], { timeout: 60000 });
  const created = JSON.parse(stdout);
  assert.equal(rows.length, 1);
  const login = await fetch(origin + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demo', password: 'fixture' }),
  });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const request = global.fetch;
  t.mock.method(global, 'fetch', (url, options) =>
    request(origin + url, { ...options, headers: { cookie } }));
  const { listTickets } = await import('../../frontend/src/services/ticketService.js');
  const result = await listTickets({ q: created.code });
  assert.equal(result.items[0].id, created.id);
  assert.equal(result.items[0].code, created.code);
  user.session_version++;
  await assert.rejects(listTickets({ q: created.code }), { status: 401 });
});
