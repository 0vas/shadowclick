import { focusDeck as activateDeck } from '../scripts/focus-deck.cjs'
import {
  test,
  expect,
  _electron as electron,
  type Page,
  type ElectronApplication,
} from '@playwright/test'
const size = 9
const press = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
const send = (p: Page) => p.locator('.clicker').evaluate((b: HTMLButtonElement) => b.click())

test('sala con varios mandos independientes, pausa y cierre', async ({}, info) => {
  test.setTimeout(90000)
  const apps: ElectronApplication[] = []
  const open = async () => {
    const app = await electron.launch({
      args: ['.', '--shadowclick-test-deck', '--shadowclick-language=es'],
      env: { ...process.env, SHADOWCLICK_TEST: '1' },
    })
    apps.push(app)
    const p = await app.firstWindow()
    p.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text().replace(/peerjs\?.*/, '[redacted]'))
    })
    await press(p, 'Continuar')
    return p
  }
  const snap = (page: Page, name: string) =>
    page.screenshot({
      path: info.outputPath(name + '.png'),
      scale: 'css',
      mask: [page.locator('.network select, .invite code')],
      maskColor: '#eee6f8',
    })
  try {
    const host = await open()
    await expect(host.getByRole('heading', { name: 'ShadowClick' })).toBeVisible()
    await host.evaluate(() => document.fonts.ready)
    const fits = async (p: Page, w: number, h: number) => {
      await expect.poll(() => p.evaluate(() => [innerWidth, innerHeight])).toEqual([w, h])
      await expect
        .poll(() =>
          p.evaluate(() => {
            const main = document.querySelector('main')!
            return (
              document.body.scrollWidth <= innerWidth &&
              document.body.scrollHeight <= innerHeight &&
              main.scrollWidth <= main.clientWidth &&
              main.scrollHeight <= main.clientHeight
            )
          }),
        )
        .toBeTruthy()
    }
    const round = async (p: Page) => {
      const key = await p.locator('.dial .key').boundingBox()
      expect(key!.width).toBeGreaterThan(95)
      expect(Math.abs(key!.width - key!.height)).toBeLessThan(1)
    }
    await fits(host, 328, 464)
    await expect(host.locator('.ninja').first()).toBeVisible()
    await expect(host.locator('.title text')).toHaveText(['SHADOW', 'CLICK'])
    const panel = await apps[0].browserWindow(host)
    await press(host, 'Fijar encima')
    await expect.poll(() => panel.evaluate((w) => w.isAlwaysOnTop())).toBe(true)
    await press(host, 'Dejar de fijar')
    await expect.poll(() => panel.evaluate((w) => w.isAlwaysOnTop())).toBe(false)
    await host.mouse.move(2, 2)
    await host.emulateMedia({ reducedMotion: 'reduce' })
    await snap(host, 'inicio')
    await host.emulateMedia({ reducedMotion: 'no-preference' })
    await press(host, 'Probar botón')
    await expect(host.getByText('Clic de prueba · 1')).toBeVisible()
    await expect(host.locator('.ribbons')).toHaveCount(1)
    await press(host, 'Cómo funciona')
    await press(host, 'Listo')
    await press(host, 'Crear sala')
    await fits(host, 328, 464)
    await host.getByLabel('Conexión').selectOption({ index: 1 })
    await press(host, 'Crear sala')
    const code = await host.locator('code').innerText({ timeout: 18000 })
    await press(host, 'Elegir destino')
    await press(host, 'Presentación de práctica')
    await snap(host, 'destino')
    await press(host, 'Compartir')
    // Exercise the write path without touching the user's clipboard.
    await apps[0].evaluate(({ clipboard }) => {
      clipboard.writeText = async (value) => {
        ;(globalThis as any).copied = value
      }
    })
    await press(host, 'Copiar código')
    await expect(host.getByRole('button', { name: 'Copiado' })).toBeVisible({ timeout: 1200 })
    expect(await apps[0].evaluate(() => (globalThis as any).copied)).toBe(code)
    const guests = [await open()]
    expect(code.startsWith('https://shadowclick.0vas.com/join/#')).toBe(true)
    for (let i = 1; i < size; i++) {
      const next = apps[1].waitForEvent('window')
      await apps[1].evaluate(({ app, BrowserWindow }) => {
        const base = app.getAppPath()
        const win = new BrowserWindow({
          show: false,
          webPreferences: {
            backgroundThrottling: false,
            preload: base + '/tests/guest-preload.cjs',
          },
        })
        void win.loadFile(base + '/dist/index.html')
      })
      guests.push(await next)
    }
    async function enter(g: Page, i: number) {
      await press(g, 'Unirme a una sala')
      await g.getByLabel('Tu nombre').fill('Ponente ' + (i + 1))
      await g.getByLabel('Código de sala').fill(code)
      await press(g, 'Unirme')
      await expect(g.locator('.digits')).toBeVisible({ timeout: 18000 })
      const row = host.locator('.person').filter({ hasText: 'Ponente ' + (i + 1) })
      await expect(row).toContainText(await g.locator('.digits').innerText())
      await expect(g.locator('.clicker')).toHaveCount(0)
    }
    await enter(guests[0], 0)
    await Promise.all(guests.slice(1).map((g, i) => enter(g, i + 1)))
    for (let i = 1; i <= size; i++) await press(host, 'Admitir a Ponente ' + i)
    await fits(host, 328, 464)
    await press(host, 'Bloquear acceso')
    await expect(host.locator('code')).toHaveCount(0)
    await expect(host.getByRole('button', { name: 'Generar QR' })).toHaveCount(0)
    await expect(host.getByRole('button', { name: 'Copiar código' })).toHaveCount(0)
    await press(host, 'Abrir admisión')
    await snap(host, 'sala')
    // Keep the second Electron process from taking keyboard focus during the demonstration.
    await apps[1].evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().forEach((w) => w.hide()),
    )
    const nextDeck = apps[0].waitForEvent('window')
    await press(host, 'Iniciar presentación')
    const deck = await nextDeck
    const win = await apps[0].browserWindow(deck)
    // Keep desktop mouse input out of the practice deck. ShadowClick sends its
    // clicks directly to webContents and still requires a visible, focused deck.
    await win.evaluate((w) => w.setIgnoreMouseEvents(true))
    const focusDeck = () => activateDeck(apps[0], deck)
    await focusDeck()
    const ready = () => Promise.all(guests.map((g) => expect(g.locator('.clicker')).toBeEnabled()))
    await ready()
    await fits(guests[0], 328, 464)
    await fits(host, 328, 464)
    await round(guests[0])
    await round(host)
    await expect(guests[0].locator('.dial .seal').first()).toBeVisible()
    await guests[0].emulateMedia({ reducedMotion: 'reduce' })
    await snap(guests[0], 'mando')

    await host.emulateMedia({ reducedMotion: 'reduce' })
    await snap(host, 'anfitrion')
    if (process.env.TEST_HIDDEN_DECK) {
      await win.evaluate((w) => w.hide())
      const lastGuest = guests[size - 1]
      await send(lastGuest)
      await expect(lastGuest.getByText(/Clic bloqueado/)).toBeVisible()
      await expect(deck.locator('.pageNumber')).toHaveText('1 / 4')
      await press(host, 'Pausar clics')
      await expect(lastGuest.locator('.clicker')).toBeDisabled()
      await press(host, 'Cerrar sala')
      await expect(lastGuest.getByText('Sesión finalizada')).toBeVisible({ timeout: 12000 })
      return
    }
    for (let i = 0; i < size; i++) {
      await ready()
      await focusDeck()
      // Simulate losing focus just after the readiness check, once per run.
      if (i === 0) {
        await panel.evaluate((w) => w.focus())
        await expect.poll(() => win.evaluate((w) => w.isFocused())).toBe(false)
      }
      const guest = guests[i]
      const rejected = guest.getByText('Clic bloqueado. El anfitrión debe activar la presentación.')
      const confirmed = guest.locator('.signal').filter({ hasText: '1 clic' })
      await send(guest)
      if (i === 0) await expect(rejected).toBeVisible()
      await expect(rejected.or(confirmed)).toBeVisible()
      // Only a confirmed focus rejection permits a new manual press in this fixture.
      // Never retry a timeout or an acknowledged click, either could skip a slide.
      if (await rejected.isVisible()) {
        await expect(deck.locator('.pageNumber')).toHaveText((i % 4) + 1 + ' / 4')
        await expect(guest.locator('.signal')).toContainText('0 clics')
        await ready()
        await focusDeck()
        await send(guest)
      }
      await expect(confirmed).toBeVisible()
      await expect(deck.locator('.pageNumber')).toHaveText(((i + 1) % 4) + 1 + ' / 4')
    }
    await ready()
    await focusDeck()
    await Promise.all(guests.map(send))
    await expect(deck.locator('.pageNumber')).toHaveText(((size + 1) % 4) + 1 + ' / 4')
    await ready()
    await panel.evaluate((w) => w.focus())
    await expect.poll(() => win.evaluate((w) => w.isFocused())).toBeFalsy()
    await send(guests[0])
    await expect(guests[0].getByText(/Clic bloqueado.*anfitrión/)).toBeVisible()
    await expect(host.getByText(/Activa la presentación/)).toBeVisible()
    await fits(host, 328, 464)
    await fits(guests[0], 328, 464)
    await expect(deck.locator('.pageNumber')).toHaveText(((size + 1) % 4) + 1 + ' / 4')
    await press(host, 'Pausar clics')
    await Promise.all(guests.map((g) => expect(g.locator('.clicker')).toBeDisabled()))
    await snap(host, 'pausa')
    await press(host, 'Gestionar ponentes')
    await fits(host, 328, 464)
    await snap(host, 'ponentes')
    await press(host, 'Retirar a Ponente ' + size)
    await expect(guests.pop()!.getByText('Sesión finalizada')).toBeVisible({ timeout: 12000 })
    if (guests.length > 1) await press(guests.pop()!, 'Salir de la sala')
    await expect(host.locator('.person')).toHaveCount(guests.length)
    {
      // A late arrival can be rejected without affecting the admitted guests.
      const late = apps[1]
        .windows()
        .find((w) => !guests.includes(w) && w.url().startsWith('file:'))!
      if (await late.getByText('Sesión finalizada').isVisible())
        await press(late, 'Volver al inicio')
      await press(late, 'Unirme a una sala')
      await late.getByLabel('Tu nombre').fill('Nuevo')
      await late.getByLabel('Código de sala').fill(code)
      await press(late, 'Unirme')
      await expect(host.locator('.person').first()).toContainText('Nuevo')
      await expect(host.locator('.waitingBadge')).toHaveText('1 en espera')
      await press(host, 'Rechazar a Nuevo')
      await expect(host.locator('.waitingBadge')).toHaveCount(0)
      await expect(late.getByText('Sesión finalizada')).toBeVisible()
    }
    await press(host, 'Volver al mando')
    await fits(host, 328, 464)
    await press(host, 'Reanudar clics')
    await ready()
    await focusDeck()
    await guests[0].keyboard.press('Space')
    await expect(deck.locator('.pageNumber')).toHaveText(((size + 2) % 4) + 1 + ' / 4')
    await press(host, 'Cerrar sala')
    await expect.poll(() => deck.isClosed()).toBe(true)
    await fits(host, 328, 464)
    await press(host, 'Crear sala')
    await fits(host, 328, 464)
    await expect(guests[0].getByText('Sesión finalizada')).toBeVisible({ timeout: 12000 })
  } finally {
    for (const app of apps) await app.close()
  }
})
