import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from '../frontend/node_modules/vite/dist/node/index.js'

const random = () => randomBytes(24).toString('hex')
const project = 'repairqa' + random().slice(0, 10)
const root = join(import.meta.dirname, '..')
const backups = mkdtempSync(join(tmpdir(), project))
const env = {
  ...process.env, COMPOSE_FILE: 'tests/compose.yaml', COMPOSE_PROJECT_NAME: project,
  COMPOSE_DISABLE_ENV_FILE: '1', QA_DB: random(), QA_ROOT: random(), QA_SECRET: random(),
  BACKUP_DIR: backups.replaceAll('\\', '/'), BACKUP_PREFIX: project, KEEP_DAYS: '7',
  MSYS_NO_PATHCONV: '1',
}
const run = (cmd, ...args) => execFileSync(cmd, args, {
  cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
}).trim()
const compose = (...args) => run('docker', 'compose', ...args)
const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
const password = random()
let server, browser
console.log('Isolated project:', project)
try {
  assert.equal(compose('config', '--services').replaceAll('\r', ''), 'db\nbackend')
  compose('up', '--build', '--wait', '--wait-timeout', '120')
  const address = compose('port', 'backend', '3000')
  assert.match(address, /^127\.0\.0\.1:\d+$/)
  compose('exec', '-T', '-e', 'QA_OWNER=' + password, 'backend', 'node', '-e', `
    const pool = require('./src/db/pool')
    const hash = require('bcrypt').hashSync(process.env.QA_OWNER, 12)
    pool.execute("INSERT INTO users(username,password_hash,role) VALUES ('qa_owner',?,'owner')",[hash])
      .finally(() => pool.end())
  `)
  server = await createServer({
    root: join(root, 'frontend'), cacheDir: join(backups, 'vite'),
    server: { host: '127.0.0.1', port: 5317, proxy: { '/api': 'http://' + address } },
  })
  await server.listen()
  const url = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: 'chrome' })
  const page = async () => {
    const p = await browser.newPage({ reducedMotion: 'reduce' })
    p.setDefaultTimeout(8000)
    return p
  }
  const login = async (name, pass) => {
    const p = await page()
    await p.goto(url + 'login')
    await p.fill('[name=username]', name)
    await p.fill('[name=password]', pass)
    await p.click('form button')
    await p.waitForSelector('.tickets')
    return p
  }
  const owner = await login('qa_owner', password)
  const staffPassword = random()
  await owner.click('aside a[href="/users"]')
  await owner.fill('[name=username]', 'qa_staff')
  await owner.fill('[name=password]', staffPassword)
  await owner.click('main form button')
  await owner.getByText('qa_staff', { exact: true }).waitFor()
  const staff = await login('qa_staff', staffPassword)
  assert.equal(await staff.locator('aside a[href="/stats"],aside a[href="/users"]').count(), 0)
  console.log('PASS owner creates staff, staff signs in, role navigation')

  const makeTicket = async () => {
    await staff.click('aside a[href="/tickets/new"]')
    for (const [name, value] of Object.entries({
      customer_name: 'Khách Kiểm Thử', customer_phone: '0900000123',
      device_type: 'Laptop', issue_description: 'Không lên nguồn',
    })) await staff.fill('[name=' + name + ']', value)
    await staff.click('main form button')
    const code = await staff.innerText('main h1[translate=no]')
    assert.match(code, /^RT-[A-Z2-9]{8}$/)
    assert.equal(await staff.locator('tbody tr').count(), 1)
    return code
  }
  const covered = new Set()
  const paths = [
    ['checking', 'waiting_parts', 'checking', 'done', 'checking', 'waiting_parts', 'done', 'delivered'],
    ['cancelled'], ['checking', 'cancelled'], ['checking', 'waiting_parts', 'cancelled'],
  ]
  for (const path of paths) {
    const code = await makeTicket()
    let from = 'received'
    for (const [i, status] of path.entries()) {
      await staff.selectOption('main select', status)
      await staff.fill('main textarea', i === 0 ? 'QA nội bộ' : 'QA công khai')
      if (i === 0) await staff.check('main input[type=checkbox]')
      await staff.click('main form button')
      await staff.locator('tbody tr').nth(i + 1).waitFor()
      assert.equal(await staff.getAttribute('main .state', 'data-status'), status)
      assert.equal(await staff.locator('tbody tr').count(), i + 2)
      assert.equal(await staff.locator('tbody tr:last-child td:last-child').innerText(), 'qa_staff')
      covered.add(from + ':' + status)
      from = status
    }
    assert.equal(await staff.locator('main select').count(), 0)
    if (from === 'delivered') {
      await staff.click('a[href$="/print"]')
      assert.ok((await staff.innerText('.print-sheet')).includes(code))
      await staff.emulateMedia({ media: 'print' })
      assert.ok(await staff.locator('.print-actions').isHidden())
      await staff.emulateMedia({ media: 'screen' })
      await staff.click('.print-actions .back-link')
      await staff.waitForSelector('main .state')
      const guest = await page()
      await guest.goto(url + 'track')
      await guest.fill('[name=code]', code)
      await guest.fill('[name=last4]', '0123')
      await guest.click('form button')
      const result = await guest.innerText('.result')
      assert.ok(result.includes('QA công khai'))
      assert.doesNotMatch(result, /QA nội bộ|0900000123|Khách Kiểm Thử|qa_staff/)
      console.log('PASS print and public tracking with synthetic data')
    }
  }
  assert.equal(covered.size, 10)
  console.log('PASS all 10 transitions, 4 tickets, 18 history rows')
  await owner.click('aside a[href="/stats"]')
  await owner.waitForSelector('.stat-value')
  assert.deepEqual(await owner.locator('.stat-value').allInnerTexts(), ['4', '0'])
  const weeks = await owner.locator('.charts section:last-child .bar-value').allInnerTexts()
  assert.equal(weeks.length, 8)
  assert.equal(weeks.reduce((sum, n) => sum + Number(n), 0), 4)
  console.log('PASS totals, open tickets and eight weekly buckets')
  await staff.click('aside nav a[href="/"]')
  await staff.fill('input[type=search]', 'Kiểm Thử')
  const filtered = staff.waitForResponse(r => {
    const u = new URL(r.url())
    return u.pathname === '/api/tickets' && u.searchParams.get('status') === 'cancelled' &&
      u.searchParams.get('q') === 'Kiểm Thử'
  })
  await staff.selectOption('.tools select', 'cancelled')
  assert.equal((await (await filtered).json()).total, 3)
  await staff.locator('tbody tr').nth(2).waitFor()
  assert.equal(await staff.locator('tbody tr').count(), 3)
  await staff.click('aside .account button')
  await staff.waitForURL(url + 'login')
  await owner.click('aside a[href="/users"]')
  const row = owner.locator('tbody tr').filter({ hasText: 'qa_staff' })
  const action = name => row.getByRole('button', { name, exact: true })
  owner.once('dialog', dialog => dialog.accept())
  await action('Khóa').click()
  await action('Mở khóa').click()
  await action('Khóa').waitFor()
  await action('Đặt lại mật khẩu').click()
  await row.locator('[name=password]').fill(random())
  await action('Lưu').click()
  await row.locator('form').waitFor({ state: 'detached' })
  console.log('PASS filtered results, logout, staff lock, unlock and reset form')
  await browser.close()
  console.log(run(shell, 'scripts/backup.sh'))
  const dumps = readdirSync(backups).filter(name => name.endsWith('.sql.gz'))
  assert.equal(dumps.length, 1)
  const restored = run(shell, 'scripts/restore.sh', env.BACKUP_DIR + '/' + dumps[0])
  console.log(restored)
  assert.match(restored, /KHOP:/)
  for (const [table, count] of [['users', 2], ['tickets', 4], ['ticket_history', 18]]) {
    assert.ok(restored.includes(table + '\t' + count))
  }
} finally {
  await browser?.close()
  await server?.close()
  compose('down', '--timeout', '5')
  rmSync(backups, { recursive: true, force: true })
}
