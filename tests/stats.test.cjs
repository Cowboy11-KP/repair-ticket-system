const { test } = require('node:test')
const assert = require('node:assert/strict')
const { buildWeekStarts, toUtcCutoff, fillWeeks } = require('../backend/src/utils/stats')

test('Sunday and Monday fall into different weeks in Vietnam', () => {
  const weeks = iso => buildWeekStarts(Date.parse(iso), 8, 7)
  assert.equal(weeks('2026-12-13T16:59:59Z').at(-1), '2026-12-07')
  assert.equal(weeks('2026-12-13T17:00:00Z').at(-1), '2026-12-14')
  assert.equal(toUtcCutoff('2026-12-14', 7), '2026-12-13 17:00:00')
})

test('eight full buckets across a year boundary including empty weeks', () => {
  const starts = buildWeekStarts(Date.parse('2027-01-04T04:00:00Z'), 8, 7)
  assert.deepEqual(starts, ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07',
    '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04'])
  const rows = fillWeeks(starts, [{ week_start: '2026-12-28', count: '3' }])
  assert.deepEqual(rows.map(row => row.count), [0, 0, 0, 0, 0, 0, 3, 0])
})
