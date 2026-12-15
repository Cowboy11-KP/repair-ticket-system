// Run from the repository root with node --test tests/status-flow.test.cjs
// Captures current behavior. Confirm the waiting_parts -> done rule with the shop.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { STATUSES, canTransition } = require('../backend/src/utils/statusFlow.js')

const expected = {
  received: ['checking', 'cancelled'],
  checking: ['waiting_parts', 'done', 'cancelled'],
  waiting_parts: ['checking', 'done', 'cancelled'],
  done: ['checking', 'delivered'],
  delivered: [],
  cancelled: [],
}

test('status vocabulary', () => {
  assert.deepEqual([...STATUSES].sort(), Object.keys(expected).sort())
})
for (const [from, next] of Object.entries(expected)) {
  for (const to of Object.keys(expected)) {
    test(from + ' -> ' + to, () => {
      assert.equal(canTransition(from, to), next.includes(to))
    })
  }
}
