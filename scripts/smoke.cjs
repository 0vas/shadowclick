// Open two copies of the installed build with isolated user profiles.
const { _electron: electron, expect, chromium } = require('@playwright/test')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const assert = require('node:assert/strict')
const press = (p, name) => p.getByRole('button', { name, exact: true }).click()
async function smoke(executablePath) {
  assert(executablePath, 'Pasa la ruta al ejecutable de ShadowClick')
  const profiles = mkdtempSync(join(tmpdir(), 'shadowclick-smoke-'))
  const apps = []
  async function open(name) {
    const app = await electron.launch({
      executablePath,
      timeout: 16000,
      args: ['--shadowclick-language=es', ...(process.env.TEST_DEV ? ['.'] : []), '--user-data-dir=' + join(profiles, name)],
    })
    apps.push(app)
    const p = await app.firstWindow()
    p.setDefaultTimeout(12000)
    await press(p, 'Continuar')
    return p
  }
  try {
    const host = await open('host')
    await press(host, 'Crear sala')
    if (!process.env.TEST_TUNNEL) await host.getByLabel('Conexión').selectOption({ index: 1 })
    await press(host, 'Presentación de práctica')
    await press(host, 'Crear sala')
    const start = Date.now()
    await host.locator('code,[role=alert]').first().waitFor({ timeout: 23000 })
    if (await host.getByRole('alert').isVisible())
      throw Error(await host.getByRole('alert').innerText())
    const code = await host.locator('code').innerText()
    console.log(
      'Room ready in',
      Date.now() - start,
      'ms',
      code.includes('.app.lhr.life/')
        ? 'localhost.run'
        : code.includes('.trycloudflare.com/')
          ? 'Cloudflare'
          : 'local',
    )
    assert(code.startsWith('https://0vas.github.io/shadowclick/join/#'))
    if (process.env.TEST_TUNNEL)
      assert(code.includes('.trycloudflare.com/') || code.includes('.app.lhr.life/'))
    let guest
    if (process.env.PORTABLE) {
      assert(process.env.TEST_TUNNEL)
      const browser = await chromium.launch({
        executablePath:
          process.env.CHROME_TEST || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      })
      apps.push(browser)
      guest = await browser.newPage()
      guest.on('pageerror', (e) => console.log(e.message.slice(0, 70)))
      await guest.goto(require('node:url').pathToFileURL(process.env.PORTABLE).href)
      await guest.getByLabel('Enlace de sala').fill(code)
    } else guest = await open('guest')
    const appURL = code.replace('https://0vas.github.io/shadowclick/join/', 'shadowclick://join/')
    if (!process.env.PORTABLE && process.platform === 'darwin') {
      await apps[1].evaluate(({ app }, url) => {
        app.emit('open-url', { preventDefault() {} }, url)
      }, appURL)
      assert((await guest.getByLabel('Código de sala').inputValue()) === appURL)
    } else if (!process.env.PORTABLE) {
      await press(guest, 'Unirme a una sala')
      await guest.getByLabel('Código de sala').fill(code)
    }
    await guest.getByLabel('Tu nombre').fill('Prueba')
    await press(guest, 'Unirme')
    await guest.locator('.digits,.state [role=status]').first().waitFor({ timeout: 33000 })
    if (!(await guest.locator('.digits').count()))
      throw Error(await guest.locator('.state').innerText())
    const digits = await guest.locator('.digits').innerText({ timeout: 33000 })
    console.log('Guest connected after', Date.now() - start, 'ms')
    await expect(host.locator('.person')).toContainText(digits)
    await press(host, 'Admitir a Prueba')
    const next = apps[0].waitForEvent('window')
    await press(host, 'Iniciar presentación')
    const deck = await next
    const win = await apps[0].browserWindow(deck)
    await expect(guest.locator('.clicker')).toBeEnabled({ timeout: 12000 })
    await apps[0].evaluate(({ app }) => app.focus({ steal: true }))
    await win.evaluate((w) => w.focus())
    await expect.poll(() => win.evaluate((w) => w.isFocused())).toBe(true)
    await guest.locator('.clicker:enabled').evaluate((b) => b.click())
    await expect(deck.locator('.pageNumber')).toHaveText('2 / 4')
    await expect(guest.locator('.signal')).toContainText('1 clic', { timeout: 9000 })
    await press(host, 'Pausar clics')
    await expect(guest.locator('.clicker')).toBeDisabled()
    await press(host, 'Cerrar sala')
    await expect.poll(() => deck.isClosed()).toBe(true)
    await expect(guest.getByText('Sesión finalizada')).toBeVisible({ timeout: 15000 })
    console.log('PASS packaged host + guest, matching digits, slide 2 / 4, pause, shutdown')
  } finally {
    for (const app of apps) await app.close()
    rmSync(profiles, { recursive: true, force: true, maxRetries: 3 })
  }
}
smoke(process.argv[2]).catch((err) => {
  console.error(err)
  process.exitCode = 1
})
