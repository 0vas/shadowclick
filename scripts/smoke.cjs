// Open two copies of the installed build with isolated user profiles.
const { _electron: electron, expect } = require('@playwright/test')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { focusDeck } = require('./focus-deck.cjs')
const assert = require('node:assert/strict')
const press = (p, name) => p.getByRole('button', { name, exact: true }).click()
async function smoke(executablePath) {
  assert(executablePath, 'Pasa la ruta al ejecutable de ShadowClick')
  const profiles = mkdtempSync(join(tmpdir(), 'shadowclick-smoke-'))
  const apps = []
  async function open(name) {
    const app = await electron.launch({
      executablePath,
      timeout: 30000,
      args: [
        '--shadowclick-test-deck',
        '--shadowclick-language=es',
        ...(process.env.TEST_DEV ? ['.'] : []),
        '--user-data-dir=' + join(profiles, name),
      ],
    })
    apps.push(app)
    const p = await app.firstWindow()
    p.setDefaultTimeout(12000)
    await press(p, 'Continuar')
    return p
  }
  try {
    const host = await open('host')
    if (process.platform !== 'darwin') {
      // Read real screen metadata on the isolated runner. No captured pixels leave the app.
      const count = await host.evaluate(
        async () => (await window.desktop.sources('desktop')).length,
      )
      assert(count > 0, 'No display available for sharing')
    }
    await press(host, 'Preferencias')
    if (!process.env.TEST_DEV) {
      const version = require('../package.json').version
      await expect(host.getByText('ShadowClick ' + version, { exact: true })).toBeVisible()
      await expect(host.getByRole('button', { name: 'Buscar actualizaciones' })).toBeVisible()
    }
    for (const name of ['Idioma', 'Tema', 'Conexión']) {
      if (name === 'Conexión') {
        await press(host, 'Listo')
        await press(host, 'Crear sala')
      }
      const picker = host.getByRole('combobox', { name, exact: true })
      await expect(picker).toHaveCSS('appearance', 'base-select')
      await picker.click()
      await expect(picker.locator('option:checked .tick')).toBeVisible()
      await host.keyboard.press('Escape')
      await expect(picker).toBeFocused()
    }
    if (!process.env.TEST_TUNNEL) await host.getByLabel('Conexión').selectOption({ index: 1 })
    // Exercise the minimum length in local installer checks only.
    const secret = process.env.TEST_TUNNEL ? require('node:crypto').randomUUID() : 't!4z'
    await host.getByRole('switch', { name: 'Agregar contraseña' }).click()
    await host.getByLabel('Contraseña').fill(secret)
    await press(host, 'Crear sala')
    const start = Date.now()
    await host.locator('code,[role=alert]').first().waitFor({ timeout: 23000 })
    if (await host.getByRole('alert').isVisible())
      throw Error(await host.getByRole('alert').innerText())
    const code = await host.locator('code').innerText()
    assert(!code.includes(secret))
    const room = require('../desktop/connection.cjs').parseConnection(code)
    assert(room)
    const backup = room.host.endsWith('.app.lhr.life')
    const cloud = room.host.endsWith('.trycloudflare.com')
    console.log(
      'Room ready in',
      Date.now() - start,
      'ms',
      backup ? 'localhost.run' : cloud ? 'Cloudflare' : 'local',
    )
    assert(code.startsWith('https://0vas.github.io/shadowclick/join/#'))
    if (process.env.TEST_TUNNEL) assert(cloud || backup)
    if (process.env.TEST_TUNNEL) await press(host, 'Gestionar ponentes')
    const guest = await open('guest')
    const appURL = code.replace('https://0vas.github.io/shadowclick/join/', 'shadowclick://join/')
    if (process.platform === 'darwin') {
      await apps[1].evaluate(({ app }, url) => {
        app.emit('open-url', { preventDefault() {} }, url)
      }, appURL)
      assert((await guest.getByLabel('Código de sala').inputValue()) === appURL)
    } else {
      await press(guest, 'Unirme a una sala')
      await guest.getByLabel('Código de sala').fill(code)
    }
    await guest.getByLabel('Tu nombre').fill('Prueba')
    await press(guest, 'Unirme')
    await guest.getByLabel('Contraseña de la sala').fill('incorrecta', { timeout: 33000 })
    await press(guest, 'Verificar contraseña')
    await expect(guest.getByRole('status')).toContainText('incorrecta', { timeout: 10000 })
    await expect(host.locator('.person')).toHaveCount(0)
    await guest.getByLabel('Contraseña de la sala').fill(secret)
    await press(guest, 'Verificar contraseña')
    await guest.locator('.digits').waitFor({ timeout: 12000 })
    if (!(await guest.locator('.digits').count()))
      throw Error(await guest.locator('.state').innerText())
    const digits = await guest.locator('.digits').innerText({ timeout: 33000 })
    console.log('Guest connected after', Date.now() - start, 'ms')
    await expect(host.locator('.person')).toContainText(digits)
    await press(host, 'Admitir a Prueba')
    await apps[1].evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().forEach((w) => w.hide()),
    )
    const next = apps[0].waitForEvent('window')
    await press(host, 'Elegir destino')
    await expect(host.locator('.modes button')).toHaveCount(2)
    await press(host, 'Presentación de práctica')
    await press(host, 'Compartir')
    await expect(host.locator('code')).toHaveText(code)
    await press(host, 'Iniciar presentación')
    const deck = await next
    await expect(guest.locator('.clicker')).toBeEnabled({ timeout: 12000 })
    await focusDeck(apps[0], deck)
    await guest.locator('.clicker:enabled').evaluate((b) => b.click())
    await expect(deck.locator('.pageNumber')).toHaveText('2 / 4')
    await expect(guest.locator('.signal')).toContainText('1 clic', { timeout: 9000 })
    await expect(host.locator('.sender')).toHaveText('Prueba')
    await expect(guest.locator('.backThumb')).toBeEnabled({ timeout: 9000 })
    await focusDeck(apps[0], deck)
    await guest.locator('.backThumb:enabled').evaluate((b) => b.click())
    await expect(deck.locator('.pageNumber')).toHaveText('1 / 4')
    await expect(host.locator('.signal')).toContainText('1 clic')
    await press(host, 'Pausar clics')
    await expect(guest.locator('.clicker')).toBeDisabled()
    await press(host, 'Cerrar sala')
    await expect.poll(() => deck.isClosed()).toBe(true)
    await expect(guest.getByText('Sesión finalizada')).toBeVisible({ timeout: 15000 })
    console.log('PASS packaged host + guest, matching digits, advance and back, pause, shutdown')
  } finally {
    for (const app of apps) await app.close()
    rmSync(profiles, { recursive: true, force: true, maxRetries: 3 })
  }
}
smoke(process.argv[2]).catch((err) => {
  console.error(err)
  process.exitCode = 1
})
