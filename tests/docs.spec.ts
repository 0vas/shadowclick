import { readFileSync } from 'node:fs'
import { test, expect, chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const version = JSON.parse(readFileSync('package.json', 'utf8')).version
test('visual guides work in both languages on desktop and phone', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_TEST })
  try {
    const page = await browser.newPage()
    const failures: string[] = []
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('requestfailed', (r) => failures.push(r.url() + ' ' + r.failure()?.errorText))
    for (const lang of ['en', 'es']) {
      await page.goto(
        pathToFileURL(
          resolve(process.env.GUIDE_ROOT || 'docs', lang === 'es' ? 'es' : '', 'index.html'),
        ).href,
      )
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('.poster h1')).toHaveText(/shadow\s*click/i, { timeout: 1000 })
      await expect(page.locator('.stats dd')).toHaveCount(6)
      for (const name of ['universal.dmg', 'windows-x64.exe', 'linux-x86_64.AppImage']) {
        const url =
          `https://github.com/0vas/shadowclick/releases/download/v${version}/ShadowClick-${version}-` +
          name
        await expect(page.locator('#install a[href="' + url + '"]')).toBeVisible()
        await expect(page.locator('#install a[href="' + url + '.sha256"]')).toBeVisible()
      }
      for (const width of [1280, 375]) {
        await page.setViewportSize({ width, height: 860 })
        await page.evaluate(() => document.fonts.ready)
        await expect(page.locator('#quickstart')).toBeVisible()
        await expect(page.locator('#architecture')).toBeVisible()
        const routes = page.locator('#architecture input[type=radio]')
        await expect(routes).toHaveCount(2, { timeout: 800 })
        await routes.last().check()
        await expect(page.locator('.route:visible')).toContainText('WebRTC')
        await routes.first().check()
        await expect(page.locator('.route:visible')).toContainText('Cloudflare')
        const steps = page.locator('#quickstart details')
        expect(await steps.count()).toBeGreaterThanOrEqual(4)
        for (const item of await steps.all()) {
          if (!(await item.evaluate((el) => el.hasAttribute('open'))))
            await item.locator('summary').click()
          await expect(item.locator('img')).toBeVisible()
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          ).toBeTruthy()
        }
        expect(
          await page.evaluate(() =>
            Array.from(document.links).every(
              (a) =>
                !a.getAttribute('href')?.startsWith('#') ||
                document.getElementById(a.hash.slice(1)),
            ),
          ),
        ).toBeTruthy()
        expect(
          await page.evaluate(() =>
            Array.from(document.images).every(
              (i) => i.complete && i.naturalWidth > 0 && i.hasAttribute('alt'),
            ),
          ),
        ).toBeTruthy()
      }
      await page.locator('header button[aria-controls="menu"]').focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#menu a').first()).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(page.locator('#menu')).toBeHidden()
      await page.locator('.statement a[href="#guest"]').click()
      await expect(page.locator('.steps details[open] summary')).toHaveAttribute('id', 'guest')
      await page.locator('button[data-move="1"]').click()
      await expect(page.locator('.steps details[open] summary')).toHaveAttribute('id', 'verify')
      await page.locator('button[data-move="-1"]').click()
      await expect(page.locator('.steps details[open] summary')).toHaveAttribute('id', 'guest')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(page.locator('[data-piece]').first()).toHaveCSS('opacity', '1')
      await page.locator('header button[aria-controls="menu"]').click()
      await page.locator('#menu a[href="#architecture"]').click()
      await expect(page.locator('#menu')).toBeHidden()
      await page.locator('header a[hreflang]').click()
      await expect(page).toHaveURL(/#architecture$/)
      await page.waitForLoadState('load')
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'es' ? 'en' : 'es')
    }
    expect(failures).toEqual([])
  } finally {
    await browser.close()
  }
})

test('guides start on Internet, describe passwords and only offer desktop targets', async () => {
  for (const lang of ['', 'es']) {
    const html = readFileSync(resolve(process.env.GUIDE_ROOT || 'docs', lang, 'index.html'), 'utf8')
    const guide = html.slice(html.indexOf('id="quickstart"'))
    expect(guide).not.toMatch(/Pestaña|Practice deck|Chrome (?:or|o) Edge/i)
    expect(guide).toMatch(/password|contraseña/i)
    expect(guide).toMatch(/different networks|redes diferentes|distintas redes/i)
  }
})
