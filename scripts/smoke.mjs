import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const path =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find(existsSync)
const base = readFileSync('dist/index.html', 'utf8').match(/href="([^"]*)mark.svg"/)[1]
const server = await preview({ base, preview: { host: '127.0.0.1', port: 4380 } })
const root = server.resolvedUrls.local[0]
const browser = await chromium.launch({ executablePath: path, headless: true })
const p = await browser.newPage({
  locale: 'ar-SA',
  colorScheme: 'light',
  viewport: { width: 1440, height: 960 },
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(12000)
const errors = []
p.on('pageerror', (err) => errors.push(err.message))
const button = (name) => p.getByRole('button', { name, exact: true }).first()
const click = (name) => button(name).click()
const snap = async (name) => {
  if (process.env.SHOTS) {
    mkdirSync('../review-output', { recursive: true })
    await p.screenshot({ path: '../review-output/' + name + '.png' })
  }
}
const audit = async (label) => {
  await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const issues = await p.evaluate(async () =>
    (
      await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })
    ).violations.map((v) => [v.id, v.nodes.length, v.nodes[0].html.slice(0, 84)]),
  )
  console.log(label, JSON.stringify(issues))
  if (issues.length) errors.push(label + JSON.stringify(issues))
}
const size = async (width, height = 900) => {
  await p.setViewportSize({ width, height })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(70)
}
const fit = async (name) => {
  const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (x > 1) errors.push([name, x])
}
const nav = async (i) => {
  const button = p.locator('aside nav button').nth(i)
  await button.click()
  await p.locator('aside nav button[aria-current="page"]').and(button).waitFor()
}
const q = (s) => p.locator('dialog ' + s)
try {
  await p.goto(root)
  await p.locator('.intro').waitFor()
  await size(1440)
  await snap('landing')
  await audit('Landing')
  await size(390, 844)
  await snap('mobile-home')
  await fit('home')
  await p.locator('.intro .primary').click()
  await p.locator('.heroRow').waitFor()
  await size(390, 844)
  await snap('mobile')
  await audit('Mobile')
  await size(1440)
  await snap('dashboard')
  await audit('Dashboard')
  await click('EN')
  await p.reload()
  await p.locator('.heroRow').waitFor()
  assert.equal(await p.locator('html').getAttribute('lang'), 'en')
  await click('Switch theme')
  await snap('dark')
  await audit('Dark')
  for (const lang of ['en', 'ar']) {
    if (lang === 'ar') {
      await click('ع')
      await click('تبديل المظهر')
    }
    for (let i = 0; i < 5; i++) {
      await nav(i)
      await p.waitForTimeout(90)
      for (const width of [320, 375, 390, 768, 1024, 1440]) {
        await size(width)
        await fit([lang, i, width])
      }
      if (lang === 'ar') {
        await snap('tab' + i)
        if (i) await audit('Tab' + i)
      }
    }
  }
  console.log('Viewport errors', errors)
  await nav(0)
  await click('مصروف')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('dialog').count(), 0)
  await click('مصروف')
  await q('input[name=name]').fill('   ')
  await q('input[name=amount]').fill('0.001')
  await click('حفظ')
  await q('[role=alert]').waitFor()
  await q('input[name=name]').fill('اختبار وفرة')
  await q('input[name=amount]').fill('15.67')
  await click('حفظ')
  await q('.receipt').waitFor()
  const pdf = await p.pdf({ format: 'A4' })
  assert.ok(pdf.length > 9000, 'receipt print')
  await click('إغلاق')
  await p.locator('.find input').fill('اختبار وفرة')
  await p.locator('.entry').first().waitFor()
  assert.equal(await p.locator('.entry').count(), 1)
  const [file] = await Promise.all([p.waitForEvent('download'), click('CSV')])
  assert.ok(readFileSync(await file.path(), 'utf8').includes('15.67'))
  await p.locator('.entry').first().click()
  await click('تعديل')
  await q('input[name=amount]').fill('12.55')
  await click('حفظ')
  await q('.receipt').waitFor()
  await click('حذف')
  await click('تأكيد')
  await p.locator('dialog').waitFor({ state: 'hidden' })
  await nav(0)
  await click('نقل')
  await q('input[name=amount]').fill('12.00')
  await q('input[name=received]').fill('3.20')
  await click('مراجعة')
  await click('تأكيد')
  await q('.receipt').waitFor()
  await click('إغلاق')
  await nav(3)
  await click('تسجيل ادخار')
  await q('input[name=amount]').fill('55')
  await click('حفظ')
  await p.locator('dialog').waitFor({ state: 'hidden' })
  await nav(4)
  await p.locator('summary').first().click()
  const [summary] = await Promise.all([p.waitForEvent('download'), click('تنزيل ملخص تجريبي')])
  const payload = readFileSync(await summary.path(), 'utf8')
  assert.equal(JSON.parse(payload).format, 'wafra-summary-v1')
  assert.ok(!payload.includes('Careem'))
  await p.goto(root + 'dashboard/?mode=local')
  await p.locator('.empty').waitFor()
  await click('دخل')
  await q('input[name=name]').fill('Test')
  await q('input[name=amount]').fill('111.11')
  await click('حفظ')
  await q('.receipt').waitFor()
  await p.reload()
  await p.getByText('Test', { exact: true }).waitFor()
  assert.equal(await p.locator('.entry').count(), 1)
  await nav(4)
  const [backup] = await Promise.all([p.waitForEvent('download'), click('تنزيل نسخة احتياطية')])
  const restored = JSON.parse(readFileSync(await backup.path(), 'utf8'))
  assert.equal(restored.entries.length, 1)
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await p.locator('[role=alert]').waitFor()
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'book.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...restored, owner: 'ندى' })),
    })
  await click('تأكيد')
  await p.locator('dialog').waitFor({ state: 'hidden' })
  await nav(0)
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('wafra:book:v1:local')).book.owner), 'ندى')
  await p.locator('h1').filter({ hasText: 'ندى' }).waitFor()
  assert.ok((await p.locator('h1').innerText()).includes('ندى'))
  await nav(3)
  await click('إضافة هدف')
  await q('input[name=name]').fill('مشروع')
  await q('input[name=amount]').fill('1000')
  await click('حفظ')
  await p.getByText('مشروع', { exact: true }).waitFor()
  await click('ضبط سقف')
  await q('input[name=amount]').fill('350')
  await click('حفظ')
  await p.locator('button.plan').waitFor()
  await nav(4)
  await click('مسح السجل المحلي')
  await click('تأكيد')
  await p.waitForFunction(() => !localStorage.getItem('wafra:book:v1:local'))
  console.log('PASS backup, restore validation, goal, budget, erasure')
  console.log('CRUD, local isolation, CSV, transfer, deposit, persistence OK')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
