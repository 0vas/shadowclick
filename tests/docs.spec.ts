import { test, expect, chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

test('visual guides work in both languages on desktop and phone', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_TEST })
  try {
    const page = await browser.newPage()
    const failures: string[] = []
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('requestfailed', (r) => failures.push(r.url() + ' ' + r.failure()?.errorText))
    for (const lang of ['en', 'es']) {
      await page.goto(pathToFileURL(resolve('docs', lang === 'es' ? 'es' : '', 'index.html')).href)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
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
      await page.locator('nav.compact a[href="#architecture"]').click()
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
