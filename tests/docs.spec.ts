import { readFileSync } from 'node:fs'
import { test, expect, chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const version = JSON.parse(readFileSync('package.json', 'utf8')).publishedVersion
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
        const passwordShot = page.locator('#password + .pair img')
        await expect(passwordShot).toBeVisible()
        await expect
          .poll(() => passwordShot.evaluate((img: HTMLImageElement) => img.naturalWidth))
          .toBeGreaterThan(0)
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
    expect(guide).toContain(lang ? 'Unirme desde el navegador' : 'Join in browser')
    expect(guide).toContain(lang ? 'Desliza atrás' : 'Slide back')
    expect(guide).not.toMatch(/Mostrar QR|Show QR/)
    expect(guide).toContain('shuriken')
    expect(guide).not.toMatch(/Share → QR code|Compartir → Código QR/)
    expect(guide).toContain('WebAssembly')
    expect(guide).not.toMatch(/Pestaña|Practice deck|Chrome (?:or|o) Edge/i)
    expect(guide).toContain(lang ? 'Agregar contraseña' : 'Add password')
    expect(guide).toContain(lang ? '4 caracteres' : '4 characters')
    expect(guide).toContain(lang ? 'Al activar Agregar contraseña' : 'Turning on Add password')
    expect(guide).not.toMatch(/eight characters|ocho caracteres|leave password blank/i)
    expect(guide).toMatch(/different networks|redes diferentes|distintas redes/i)
  }
})

test('guide theme follows the system, remembers overrides, and supports both network diagrams', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_TEST })
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 820 },
      colorScheme: 'dark',
      reducedMotion: 'reduce',
    })
    const root = resolve(process.env.GUIDE_ROOT || 'docs')
    await page.goto(pathToFileURL(resolve(root, 'es/index.html')).href + '#architecture')
    const theme = page.locator('header button#theme')
    const menu = page.getByRole('menu')
    const option = (name: string) => menu.getByRole('menuitemradio', { name })
    await expect(theme).toHaveAccessibleName('Tema de la guía', { timeout: 1000 })
    await theme.click()
    await expect(menu).toBeVisible()
    await expect(option('Sistema')).toBeChecked()
    await expect(option('Sistema')).toBeFocused()
    await expect(menu.locator('button svg')).toHaveCount(3)
    await page.keyboard.press('ArrowDown')
    await expect(option('Claro')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(theme).toBeFocused()
    await expect(theme).toHaveAttribute('aria-expanded', 'false')
    await expect(menu).toBeHidden()
    const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)
    await expect.poll(scheme).toBe('dark')
    await theme.press('ArrowDown')
    await page.keyboard.press('Shift+Tab')
    await expect(theme).toBeFocused()
    await expect(menu).toBeHidden({ timeout: 600 })
    await theme.click()
    await option('Claro').click()
    await expect(menu).toBeHidden()
    await page.reload()
    expect(await scheme()).toBe('light')
    await page.locator('header a[hreflang]').click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(theme).toHaveAccessibleName('Guide theme')
    await theme.press('Enter')
    await expect(option('Light')).toBeChecked()
    await page.keyboard.press('End')
    await expect(option('Dark')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(theme).toBeFocused()
    await page.emulateMedia({ colorScheme: 'light' })
    for (const w of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width: w, height: 840 })
      await page.evaluate(() => document.fonts.ready)
      await theme.click()
      await expect(option('Dark')).toBeChecked()
      await expect(menu).toBeInViewport({ ratio: 1 })
      await page.mouse.click(5, 290)
      await expect(menu).toBeHidden()
      expect(await scheme()).toBe('dark')
      for (const mode of ['online', 'lan']) {
        await page.locator('#architecture input[value="' + mode + '"]').check()
        const route = page.locator('.route:visible')
        await expect(route.locator('.hop')).toHaveCount(3)
        await expect(route).toContainText(mode === 'lan' ? 'WebRTC' : 'Cloudflare')
        await expect(page.locator('#architecture .trace li')).toHaveCount(4)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        ).toBeTruthy()
      }
    }
    await theme.click()
    await option('System').click()
    await expect.poll(scheme).toBe('light')
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(scheme).toBe('dark')
  } finally {
    await browser.close()
  }
})

test('create first, share later, switch targets and collapse the remote in both languages', () => {
  for (const language of ['es', 'en']) {
    const html = readFileSync(
      resolve(process.env.GUIDE_ROOT || 'docs', language === 'es' ? 'es' : '', 'index.html'),
      'utf8',
    )
    const flow = html.slice(html.indexOf('id="host"'), html.indexOf('id="targets"'))
    expect(flow).not.toMatch(/Crear sala → Aplicación|Create room → App/)
    expect(flow).toMatch(language === 'es' ? /Elegir destino/ : /Choose target/)
    expect(html).toMatch(language === 'es' ? /Cambiar destino/ : /Change target/)
    expect(html).toMatch(language === 'es' ? /Modo compacto/ : /Compact mode/)
  }
})

test('the public practice deck cycles through the same four slides in both languages', async ({ page }) => {
  const base = 'https://shadowclick.0vas.com/demo/'
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route(base + '**', route => {
    const file = new URL(route.request().url()).pathname.slice('/demo/'.length) || 'index.html'
    return route.fulfill({ path: resolve('web-dist/demo', file) })
  })
  for (const lang of ['es', 'en']) {
    await page.setViewportSize(lang === 'es' ? { width: 360, height: 740 } : { width: 1366, height: 768 })
    const folder = lang === 'es' ? 'docs/es/' : 'docs/'
    const guide = readFileSync(resolve('web-dist', folder, 'index.html'), 'utf8')
    const link = guide.match(/class="practice-demo">\s*<a href="([^"]+)"/)?.[1]
    expect(link).toBeTruthy()
    const destination = new URL(link!, new URL('/' + folder, base))
    expect(destination.href).toBe(base + '?lang=' + lang)
    await page.goto(destination.href)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const counter = page.locator('.pageNumber')
    await expect(counter).toHaveText('1 / 4')
    await page.locator('main').click()
    await expect(counter).toHaveText('2 / 4')
    await page.keyboard.press('ArrowLeft')
    await expect(counter).toHaveText('1 / 4')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    await page.locator('main').click()
    await expect(page.locator('h1')).toHaveText(lang === 'es' ? 'Fin del ensayo' : 'End of practice')
    await page.locator('main').click()
    await expect(counter).toHaveText('1 / 4')
  }
  expect(errors).toEqual([])
})
