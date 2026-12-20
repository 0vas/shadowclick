import { test, expect, _electron as electron, type Page } from '@playwright/test'
import { focusDeck } from '../scripts/focus-deck.cjs'
const press = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true }).click({ timeout: 4000 })
const launch = () =>
  electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=es'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
test('La sala sobrevive al cambio de ventana y los dos mandos se compactan', async ({}, info) => {
  test.setTimeout(60000)
  const host = await launch(),
    guest = await launch()
  try {
    const h = await host.firstWindow(),
      g = await guest.firstWindow()
    const shot = async (p: Page, name: string) =>
      p.screenshot({
        path: info.outputPath(name + '.png'),
        scale: 'css',
        mask: [p.locator('code,.number,.network select')],
      })
    await press(h, 'Continuar')
    await press(h, 'Crear sala')
    await expect(h.locator('.source,.modes')).toHaveCount(0, { timeout: 1000 })
    await h.getByLabel('Conexión').selectOption({ index: 1 })
    await shot(h, 'crear')
    await press(h, 'Crear sala')
    const invite = await h.locator('code').innerText({ timeout: 12000 })
    await shot(h, 'sala')
    await press(g, 'Continuar')
    await press(g, 'Unirme a una sala')
    await g.getByLabel('Tu nombre').fill('Alex')
    await g.getByLabel('Código de sala').fill(invite)
    await press(g, 'Unirme')
    await expect(g.locator('.digits')).toBeVisible({ timeout: 18000 })
    await press(h, 'Admitir a Alex')
    await expect(h.getByRole('button', { name: 'Iniciar presentación' })).toBeDisabled()
    await press(h, 'Elegir destino')
    await press(h, 'Presentación de práctica')
    await shot(h, 'picker')
    await press(h, 'Compartir')
    await expect(h.locator('code')).toHaveText(invite)
    const next = host.waitForEvent('window')
    await press(h, 'Iniciar presentación')
    const deck = await next
    await expect(g.locator('.clicker')).toBeEnabled()
    await expect(g.getByText(/O pulsa/)).toHaveCount(0)
    await expect(g.locator('kbd')).toHaveText('Espacio')
    await g.emulateMedia({ reducedMotion: 'no-preference' })
    const volley = g.locator('.volley')
    const checkVolley = async (kind: string) => {
      await expect(volley).toHaveAttribute('data-kind', kind, { timeout: 400 })
      await expect(volley.locator('.wing')).toHaveCount(2)
      if (kind === 'shuriken') {
        await expect(volley.locator('.dart')).toHaveCount(2, { timeout: 250 })
        const midline = await g.locator('.clicker').evaluate((el) => {
          const r = el.getBoundingClientRect()
          return r.top + r.height / 2
        })
        for (const dart of await volley.locator('.dart').all()) {
          const box = await dart.boundingBox()
          expect(Math.abs(box!.y + box!.height / 2 - midline)).toBeLessThan(1)
        }
      }
      await expect(volley).toHaveCSS('pointer-events', 'none')
      await expect(h.locator('.volley')).toHaveCount(0)
      await expect(volley).toHaveCount(0, { timeout: 1500 })
    }
    await shot(g, 'mando')
    await shot(h, 'host')
    await press(g, 'Fijar encima')
    await press(g, 'Modo compacto')
    const mini = async (p: Page) =>
      expect.poll(() => p.evaluate(() => innerHeight)).toBeLessThanOrEqual(60)
    await mini(g)
    await expect(g.getByRole('button', { name: 'Dejar de fijar' })).toBeVisible()
    await shot(g, 'compacto')
    await expect(g.locator('.shortcut')).toBeHidden({ timeout: 600 })
    await g.locator('.clicker').click({ trial: true, timeout: 1200 })
    await focusDeck(host, deck)
    await g.locator('.clicker').evaluate((el: HTMLButtonElement) => el.click())
    await expect(g.locator('.pulse')).toHaveCount(1)
    await checkVolley('shuriken')
    await expect(deck.locator('.pageNumber')).toHaveText('2 / 4')
    await expect(g.locator('.signal')).toContainText('1')
    await press(g, 'Expandir mando')
    await expect.poll(() => g.evaluate(() => [innerWidth, innerHeight])).toEqual([328, 464])
    await press(h, 'Modo compacto')
    await mini(h)
    await press(h, 'Pausar clics')
    await expect(g.locator('.clicker')).toBeDisabled()
    await press(h, 'Reanudar clics')
    await expect(g.locator('.clicker')).toBeEnabled()
    await press(h, 'Expandir mando')
    await press(h, 'Cambiar destino')
    await expect(g.locator('.clicker')).toBeDisabled()
    await press(h, 'Cancelar')
    await expect(h.getByRole('button', { name: 'Reanudar clics' })).toBeEnabled()
    await press(h, 'Cambiar destino')
    await press(h, 'Presentación de práctica')
    await press(h, 'Compartir')
    await expect(g.locator('.clicker')).toBeDisabled()
    await press(h, 'Gestionar ponentes')
    await press(h, 'Mostrar código')
    await expect(h.locator('code')).toHaveText(invite)
    await expect(h.locator('.person')).toContainText('Alex')
    await press(h, 'Volver al mando')
    await press(h, 'Reanudar clics')
    await expect(g.locator('.clicker')).toBeEnabled()
    await focusDeck(host, deck)
    await g.keyboard.press('Space')
    await checkVolley('kunai')
    await expect(deck.locator('.pageNumber')).toHaveText('3 / 4')
    await expect(h.locator('.signal')).toContainText('2 clics')
    await expect(g.locator('.clicker')).toBeEnabled()
    await g.emulateMedia({ reducedMotion: 'reduce' })
    await focusDeck(host, deck)
    await g.locator('.clicker').evaluate((el: HTMLButtonElement) => el.click())
    await expect(g.locator('.volley')).toHaveCount(0)
    await expect(deck.locator('.pageNumber')).toHaveText('4 / 4')
    await expect(g.locator('.signal')).toContainText('3 clics')
    await g.emulateMedia({ reducedMotion: 'no-preference' })
    for (const [i, effect] of ['shuriken', 'kunai', 'pulse'].entries()) {
      await press(g, 'Preferencias')
      await g.getByLabel('Efecto de clic').selectOption(effect)
      await press(g, 'Listo')
      await expect(g.locator('.clicker')).toBeEnabled()
      await focusDeck(host, deck)
      await g.locator('.clicker').evaluate((el: HTMLButtonElement) => el.click())
      if (effect === 'pulse') await expect(volley).toHaveCount(0)
      else await checkVolley(effect)
      await expect(deck.locator('.pageNumber')).toHaveText(i + 1 + ' / 4')
      await expect(g.locator('.signal')).toContainText(i + 4 + ' clics')
    }
    await press(g, 'Modo compacto')
    await press(h, 'Cerrar sala')
    await expect(g.getByText('Sesión finalizada')).toBeVisible()
    await expect.poll(() => g.evaluate(() => innerHeight)).toBe(464)
  } finally {
    await guest.close()
    await host.close()
  }
})
