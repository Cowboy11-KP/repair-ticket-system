const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { resolve } = require('node:path');
const mysql = require('mysql2/promise');

// Opt in with RUN_INVENTORY_DB=1. Never connect to the application's database.
test('MySQL inventory, warranty, margins, online decisions and reminders', { skip: process.env.RUN_INVENTORY_DB !== '1' }, async t => {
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
  for (const file of ['schema.sql', 'upgrade-v16.sql', 'upgrade-v16.sql', 'upgrade-intake.sql', 'upgrade-intake.sql']) {
    await conn.query(readFileSync(resolve(__dirname, '../../db', file), 'utf8'));
  }
  Object.assign(process.env, { DB_HOST: options.host, DB_PORT: String(port), DB_USER: options.user,
    DB_PASSWORD: password, DB_NAME: 'repairdesk', DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'true' });
  for (let i = 0; i < 2; i++) {
    await conn.query(readFileSync(resolve(__dirname, '../../db/upgrade-estimates.sql'), 'utf8'));
  }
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

  const { decide, timeline } = require('../src/utils/customerDecision');
  const notifications = require('../src/utils/notifications');
  await terms(conn, { id: 1, status: 'delivered' }, { warranty_days: 5, other_cost: 50 });
  await conn.query(`INSERT INTO tickets(code,customer_name,customer_phone,phone_last4,device_type,issue_description,created_by,status,due_date)
    VALUES ('RT-22222222','QA','0900000000','0000','PC','Test',1,'awaiting_approval',DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR));
    INSERT INTO quotes(ticket_id,items,discount,total,decision,created_by) VALUES(2,'[]',0,500,'pending',1)`);
  const payload = { code: 'RT-22222222', phone: '0900000000', quote_id: 2, decision: 'approved' };
  async function respond(body) {
    const c = await pool.getConnection();
    try {
      await c.beginTransaction();
      const status = await decide(c, body);
      if (status === 200) await c.commit();
      else await c.rollback();
      return status;
    } finally { c.release(); }
  }
  assert.equal(await respond({ ...payload, phone: '0901000000' }), 404);
  assert.equal(await respond({ ...payload, quote_id: 1 }), 409);
  const replies = await Promise.all([respond(payload), respond(payload)]);
  assert.deepEqual(replies.sort(), [200, 409]);
  const [quotes] = await conn.query('SELECT * FROM quotes WHERE ticket_id=2');
  assert.equal(timeline([], quotes)[0].kind, 'quote');
  assert.deepEqual((await notifications(pool)).map(row => row.kind), ['approved','today','warranty']);
  const [[updated]] = await conn.query('SELECT status,deposit FROM tickets WHERE id=2');
  assert.equal(updated.status, 'repairing');
  assert.equal(updated.deposit, 0);

  const app = require('express')();
  app.use('/api/tickets', require('express').json({ limit: '900kb' }));
  app.use(require('express').json());
  app.use('/api/track', require('../src/routes/track'));
  process.env.SESSION_SECRET = randomUUID();
  app.use(require('cookie-parser')());
  app.use('/api', require('../src/routes/auth'));
  let lostTicket;
  app.post('/api/tickets', (req, res, next) => {
    if (!lostTicket && req.body.customer_name === 'Khách thử') {
      const send = res.json.bind(res);
      res.json = data => {
        if (res.statusCode !== 201) return send(data);
        lostTicket = data;
        res.status(503);
        return send({});
      };
    }
    next();
  });
  app.use('/api/tickets', require('../src/routes/tickets'));
  app.use('/api/users', require('../src/routes/users'));
  app.use('/api/stats', stats);
  if (process.env.RUN_MOBILE_WEB === '1' || process.env.RUN_REACT_WEB === '1') {
    const web = resolve(__dirname, '../../frontend/dist');
    app.use('/mobile', require('express').static(resolve(__dirname, '../../mobile/build/web')));
    app.use(require('express').static(web));
    app.get(/^\/(login|tickets|track|stats)(\/.*)?$/, (_, res) => res.sendFile(resolve(web, 'index.html')));
  }
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  function post(path, body) {
    return fetch('http://127.0.0.1:' + server.address().port + '/api/track' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
  }
  await conn.query(`INSERT INTO tickets(code,customer_name,customer_phone,phone_last4,device_type,issue_description,created_by,status)
    VALUES ('RT-33333333','QA','0900000000','0000','PC','Test',1,'awaiting_approval');
    INSERT INTO quotes(ticket_id,items,discount,total,decision,created_by) VALUES(3,'[]',0,750,'pending',1)`);
  const lookup = { code: 'RT-33333333', phone_last4: '0000' };
  const initial = await (await post('', lookup)).json();
  assert.equal(initial.quote.total, 750);
  assert.equal(initial.quote.decision, 'pending');
  const choice = { ...payload, code: lookup.code, quote_id: 3, decision: 'rejected' };
  assert.equal((await post('/decision', choice)).status, 200);
  assert.equal((await post('/decision', choice)).status, 409);
  const final = await (await post('', lookup)).json();
  assert.equal(final.status, 'cancelled');
  assert.equal(final.quote.decision, 'rejected');
  assert.equal(final.history.at(-1).changed_by, 'Khách hàng');

  const origin = 'http://127.0.0.1:' + server.address().port;
  const passwordHash = await require('bcrypt').hash('fixture', 4);
  await conn.execute("INSERT INTO users(username,password_hash,role) VALUES ('demo',?,'staff')", [passwordHash]);
  await conn.execute('UPDATE users SET password_hash=? WHERE id=1', [passwordHash]);
  async function login(username) {
    const response = await fetch(origin + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'fixture' }),
    });
    assert.equal(response.status, 200);
    return response.headers.get('set-cookie').split(';')[0];
  }
  const staff = await login('demo');
  const owner = await login('tester');
  const key = randomUUID();
  const body = { customer_name: 'QA', customer_phone: '0900000000', device_type: 'PC', issue_description: 'Test' };
  const create = (cookie, data = body, requestKey = key) => fetch(origin + '/api/tickets', {
    method: 'POST', headers: { cookie, 'Content-Type': 'application/json', 'Idempotency-Key': requestKey },
    body: JSON.stringify(data),
  });
  await t.test('auth and idempotent intake with independent MySQL transactions', async () => {
    assert.equal((await create('')).status, 401);
    const expired = require('jsonwebtoken').sign({ sub: '1', version: 0 },
      process.env.SESSION_SECRET, { expiresIn: -1 });
    assert.equal((await create('token=' + expired)).status, 401);
    assert.equal((await create(staff, body, 'bad')).status, 400);
    assert.equal((await fetch(origin + '/api/users', { headers: { cookie: staff } })).status, 403);
    assert.equal((await fetch(origin + '/api/users', { headers: { cookie: owner } })).status, 200);
    const pair = await Promise.all([create(staff), create(staff)]);
    assert.deepEqual(pair.map(r => r.status), [201, 201]);
    assert.equal(pair.filter(r => r.headers.has('Idempotency-Replayed')).length, 1);
    const first = await pair[0].json();
    assert.deepEqual(await pair[1].json(), first);
    assert.deepEqual(await (await create(staff, { device_type: 'PC', ...body })).json(), first);
    const conflict = await create(staff, { ...body, device_type: 'Phone' });
    assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).reason, 'key_conflict');
    const [[counts]] = await conn.query('SELECT COUNT(*) n FROM ticket_history WHERE ticket_id=?', [first.id]);
    assert.equal(counts.n, 1);
    const other = await create(owner);
    assert.equal(other.status, 201);
    assert.notEqual((await other.json()).id, first.id);
    const rollbackKey = randomUUID();
    assert.equal((await create(staff, { ...body, photo: 'invalid' }, rollbackKey)).status, 400);
    assert.equal((await create(staff, body, rollbackKey)).status, 201);
    const tracking = { code: first.code, phone_last4: '0000' };
    assert.equal((await post('', tracking)).status, 200);
    assert.equal((await post('', { ...tracking, phone_last4: '9999' })).status, 404);
  });
  await t.test('intake estimate is calculated independently of formal quotes', async () => {
    const estimate = { items: [{ label: 'Pin', qty: 2, price: 300000 }], discount: 50000 };
    const requestKey = randomUUID();
    const invalid = { ...estimate, discount: 700000 };
    assert.equal((await create(staff, { ...body, estimate: invalid }, requestKey)).status, 400);
    const response = await create(staff, { ...body, estimate }, requestKey);
    assert.equal(response.status, 201);
    const { id } = await response.json();
    const detail = await (await fetch(origin + '/api/tickets/' + id, { headers: { cookie: staff } })).json();
    assert.equal(detail.ticket.status, 'received');
    assert.deepEqual(detail.ticket.estimate, { ...estimate, total: 550000 });
    assert.deepEqual(detail.quotes, []);
  });
  await t.test('delivery, payment lock, refund and revenue after reopening', async () => {
    const estimate = { items: [{ label: 'Pin', qty: 1, price: 600000 }] };
    assert.equal((await create(staff, { ...body, estimate, deposit: 600001 }, randomUUID())).status, 400);
    const { id } = await (await create(staff, { ...body, estimate, deposit: 200000 }, randomUUID())).json();
    const url = origin + '/api/tickets/' + id;
    const read = async () => (await (await fetch(url, { headers: { cookie: staff } })).json()).ticket;
    const send = (data, cookie = staff, path = 'status') => fetch(url + '/' + path, {
      method: path === 'status' ? 'PATCH' : 'POST',
      headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    const revenue = async () => {
      const result = await (await fetch(origin + '/api/stats', { headers: { cookie: owner } })).json();
      assert.equal(result.by_status.length, 5);
      return result.per_week.reduce((sum, week) => sum + week.amount, 0);
    };
    const start = await revenue();
    const payment = { confirmed: true, total: 600000, deposit: 200000, cash: 100000, transfer: 300000, quote_id: null };
    const delivery = { status: 'delivered', from: 'received', revision: (await read()).revision, payment };
    assert.equal((await send({ ...delivery, payment: null })).status, 409);
    assert.equal((await send({ ...delivery, payment: { ...payment, cash: 0 } })).status, 400);
    assert.equal((await send({ ...delivery, payment: { ...payment, confirmed: false } })).status, 400);
    const pair = await Promise.all([send(delivery), send(delivery)]);
    assert.equal(pair.filter(r => r.ok).length, 1);
    assert.equal((await read()).payment.transfer, 300000);
    assert.equal(await revenue(), start + 600000);
    assert.equal((await send(estimate, owner, 'quotes')).status, 409);
    assert.equal((await send({ other_cost: 1, warranty_days: 0 }, owner, 'terms')).status, 409);
    const reopen = { status: 'done', from: 'delivered', revision: (await read()).revision };
    assert.equal((await send(reopen)).status, 403);
    assert.equal((await send(reopen, owner)).status, 200);
    assert.equal(await revenue(), start);
    assert.equal((await send(delivery)).status, 409);
    assert.equal((await send({ ...delivery, from: 'done', revision: (await read()).revision })).status, 200);
    assert.equal(await revenue(), start + 600000);
    assert.equal((await send({ ...reopen, status: 'cancelled', revision: (await read()).revision }, owner)).status, 200);
    assert.equal((await send({ amount: 200000 }, staff, 'refund')).status, 200);
    assert.equal((await send({ amount: 200000 }, staff, 'refund')).status, 409);
    assert.equal((await read()).deposit, 0);
    assert.equal(await revenue(), start);
  });
  await t.test('online approval preserves stage and cannot mutate a paid ticket', async () => {
    const { id, code } = await (await create(staff, body, randomUUID())).json();
    const url = origin + '/api/tickets/' + id;
    const read = async () => (await (await fetch(url, { headers: { cookie: staff } })).json());
    const send = (path, data) => fetch(url + '/' + path, {
      method: path === 'status' ? 'PATCH' : 'POST',
      headers: { cookie: staff, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    assert.equal((await send('status', { status: 'done' })).status, 200);
    assert.equal((await send('quotes', { items: [{ label: 'Miễn phí', qty: 1, price: 0 }], previous: 0 })).status, 200);
    const quote_id = (await read()).quotes[0].id;
    const approval = { code, phone: body.customer_phone, quote_id, decision: 'approved' };
    assert.equal(await respond(approval), 200);
    const { ticket } = await read();
    assert.equal(ticket.status, 'done');
    assert.equal((await send('status', { status: 'delivered', from: 'done', revision: ticket.revision,
      payment: { total: 0, deposit: 0, cash: 0, transfer: 0, quote_id, confirmed: true } })).status, 200);
    assert.equal(await respond(approval), 409);
  });
  if (process.env.RUN_REACT_WEB === '1') await t.test('React checkout in Chrome', async () => {
    const child = require('node:child_process').spawn(process.env.PYTHON || 'python',
      [resolve(__dirname, 'checkout.py'), origin], { stdio: 'inherit', timeout: 90000 });
    const [code] = await require('node:events').once(child, 'exit');
    assert.equal(code, 0);
  });
  if (process.env.RUN_MOBILE_WEB === '1') await t.test('Playwright Flutter Web and React', async () => {
    const child = require('node:child_process').spawn(process.env.PYTHON || 'python',
      [resolve(__dirname, '../../mobile/tool/web_qa.py'), origin], { stdio: 'inherit', timeout: 120000 });
    const [code] = await require('node:events').once(child, 'close');
    assert.equal(code, 0);
  });
  if (process.env.DART_EXE) await t.test('Dart to MySQL to React', async t => {
    const { stdout } = await require('node:util').promisify(require('node:child_process').execFile)(
      process.env.DART_EXE, [resolve(__dirname, '../../mobile/tool/intake.dart'), origin, 'detail'], { timeout: 60000 });
    const created = JSON.parse(stdout);
    assert.equal(created.id, lostTicket.id);
    assert.equal(created.code, lostTicket.code);
    const [[history]] = await conn.execute('SELECT id,photo FROM ticket_history WHERE ticket_id=?', [created.id]);
    assert.ok(history.photo.length > 100);
    const image = origin + '/api/tickets/' + created.id + '/photos/' + history.id;
    assert.equal((await fetch(image)).status, 401);
    const download = await fetch(image, { headers: { cookie: staff } });
    assert.equal(download.headers.get('content-type'), 'image/jpeg');
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), history.photo);
    const lookup = await post('', { code: created.code, phone_last4: '0000' });
    assert.equal(lookup.status, 200);
    const publicData = await lookup.json();
    assert.equal(publicData.code, created.code);
    assert.doesNotMatch(JSON.stringify(publicData), /photo|0900000000|data:image/);
    const request = global.fetch;
    t.mock.method(global, 'fetch', (url, options) =>
      request(origin + url, { ...options, headers: { cookie: staff } }));
    const { listTickets, getTicket } = await import('../../frontend/src/services/ticketService.js');
    const result = await listTickets({ q: created.code });
    assert.equal(result.total, 1);
    assert.equal(result.items[0].id, created.id);
    assert.equal((await getTicket(created.id)).ticket.code, created.code);
    await conn.query("UPDATE users SET is_active=0 WHERE username='demo'");
    await assert.rejects(getTicket(created.id), { status: 401 });
  });
});
