import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
const server = await preview({
  base: readFileSync('dist/index.html', 'utf8').match(/href="([^"]*)mark.svg"/)[1],
  preview: { host: '127.0.0.1', port: 4385 },
})
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync),
})
const root = server.resolvedUrls.local[0]
const p = await browser.newPage({ viewport: { width: 1440, height: 1040 }, reducedMotion: 'reduce' })
p.setDefaultTimeout(7500)
mkdirSync('docs/media', { recursive: true })
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(140)
  await p.screenshot({ path: 'docs/media/' + name + '.png' })
}
const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
try {
  await p.goto(root)
  await p.locator('.intro').waitFor()
  await p.setViewportSize({ width: 1200, height: 630 })
  await p.addStyleTag({
    content:
      '.intro{padding-top:27px!important;padding-bottom:200px!important}.intro h1{font-size:62px!important}.showcase{transform:scale(.88)}',
  })
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'public/og-image.png' })
  await p.setViewportSize({ width: 1440, height: 1040 })
  await p.reload()
  await p.locator('.intro').waitFor()
  await shot('start')
  await p.locator('.intro .primary').click()
  await p.locator('.heroRow').waitFor()
  await shot('dashboard')
  await click('مصروف')
  await p.locator('dialog input[name=name]').fill('قهوة الصباح')
  await p.locator('dialog input[name=amount]').fill('19.50')
  await shot('entry')
  await click('حفظ')
  await p.locator('.receipt').waitFor()
  await shot('receipt')
  await click('إغلاق')
  await click('التحليلات')
  await p.waitForTimeout(3000)
  await shot('insights')
  await click('الخطط')
  await shot('goals')
  await click('EN')
  await click('Switch theme')
  await click('Overview')
  await shot('dark')
  await p.setViewportSize({ width: 390, height: 844 })
  await click('ع')
  await click('تبديل المظهر')
  await shot('mobile')
} finally {
  await browser.close()
  await server.close()
}
