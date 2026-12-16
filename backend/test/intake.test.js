const { test } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db/pool');
const router = require('../src/routes/tickets');

const create = router.stack.find(layer =>
  layer.route?.path === '/' && layer.route.methods.post
).route.stack[0].handle;

for (const [name, serial, confirmation, expected] of [
  ['no serial', '', undefined, 201],
  ['new serial', 'NEW', undefined, 201],
  ['open ticket', ' SN ', undefined, 409],
  ['old confirmation', 'SN', 11, 409],
  ['confirmed open ticket', 'SN', 12, 201],
]) {
  test(name, async t => {
    const events = [];
    const open = { id: 12, code: 'RT-ABCDEFGH', status: 'checking' };
    t.mock.method(pool, 'getConnection', async () => ({
      beginTransaction() {},
      async execute(sql, values) {
        if (sql.startsWith('SELECT')) {
          assert.match(sql, /status NOT IN \('delivered', 'cancelled'\)/);
          return [values[0] === 'SN' ? [open] : []];
        }
        events.push('insert');
        return [{ insertId: 23 }];
      },
      query() {},
      commit() { events.push('commit'); },
      rollback() { events.push('rollback'); },
      release() { events.push('release'); },
    }));
    const body = {
      customer_name: 'Demo', customer_phone: '0900000000', device_type: 'Laptop',
      issue_description: 'Test', serial_no: serial, confirm_duplicate_id: confirmation,
    };
    const res = {
      status(code) { this.code = code; return this; },
      json(data) { this.data = data; },
    };
    await create({ body, user: { id: 1 } }, res);
    assert.equal(res.code, expected);
    if (expected === 409) {
      assert.deepEqual(res.data.duplicate, open);
      assert.deepEqual(events, ['rollback', 'release']);
    } else {
      assert.deepEqual(events, ['insert', 'insert', 'commit', 'release']);
    }
  });
}
