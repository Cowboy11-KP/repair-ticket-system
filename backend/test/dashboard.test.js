const { test } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db/pool');
const stats = require('../src/routes/stats');
const tickets = require('../src/routes/tickets');
const { buildWeekStarts } = require('../src/utils/stats');
const { deadlines } = require('../src/utils/deadlines');

async function get(router, path, query = {}) {
  const route = router.stack.find(layer => layer.route?.path === path && layer.route.methods.get);
  let result;
  await route.route.stack[0].handle({ query }, {
    json(data) { result = data; },
    sendStatus(code) { result = code; },
  });
  return result;
}

test('dashboard fills missing weeks and excludes closed tickets from open count', async t => {
  const weeks = buildWeekStarts(Date.now(), 8, 7);
  const summary = { overdue: 1, today: 2, tomorrow: 3 };
  t.mock.method(pool, 'execute', async () => [[
    { status: 'done', count: 4 }, { status: 'delivered', count: 2 }, { status: 'cancelled', count: 1 },
  ]]);
  t.mock.method(pool, 'query', async sql => {
    if (sql.includes('ticket_history')) return [[{ week_start: weeks[7], delivered: 2, amount: '345000', cost: '350000' }]];
    if (sql.includes('due_date')) return [[summary]];
    return [[{ week_start: weeks[0], count: 7 }]];
  });
  const report = await get(stats, '/');
  assert.equal(report.total, 7);
  assert.equal(report.open, 4);
  assert.deepEqual(report.deadlines, summary);
  assert.equal(report.per_week.length, 8);
  assert.deepEqual(report.per_week[0], { week_start: weeks[0], count: 7, delivered: 0, amount: 0, cost: 0, profit: 0 });
  assert.deepEqual(report.per_week[7], { week_start: weeks[7], count: 0, delivered: 2, amount: 345000, cost: 350000, profit: -5000 });
});

test('deadline filters apply equally to totals and rows and combine with ticket filters', async t => {
  const queries = [];
  t.mock.method(pool, 'query', async (sql, params) => {
    queries.push({ sql, params });
    return [[{ total: 0 }]];
  });
  for (const due of ['overdue', 'today', 'tomorrow']) {
    queries.length = 0;
    await get(tickets, '/', { due, status: 'checking' });
    assert.equal(queries.length, 2);
    for (const { sql, params } of queries) {
      assert.ok(sql.includes(deadlines[due]));
      assert.equal(params[0], 'checking');
    }
  }
  assert.equal(await get(tickets, '/', { due: 'unknown' }), 400);
});
