// Run after npm run build. Isolated Electron profiles, local practice deck only.
const { _electron, expect } = require('@playwright/test')
const { writeFileSync } = require('node:fs')
const dir = 'docs/assets/'
const press = (page, name) => page.getByRole('button', { name, exact: true }).click()
async function capture(locale) {
  const text = (en, es) => (locale === 'en' ? en : es)
  const apps = []
  const open = async () => {
    const app = await _electron.launch({
      args: ['.', '--shadowclick-language=' + locale],
      env: { ...process.env, SHADOWCLICK_TEST: '1' },
    })
    apps.push(app)
    const p = await app.firstWindow()
    p.setDefaultTimeout(6000)
    await p.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
    await press(p, text('Continue', 'Continuar'))
    await p.evaluate(() => document.fonts.ready)
    return p
  }
  const shot = async (p, name) => {
    await p.mouse.move(2, 2)
    // Scrub the UI before writing any image, including network addresses and check numbers.
    await p.evaluate(() => {
      for (const el of document.querySelectorAll('.invite code'))
        el.textContent = 'https://…/join/#••••'
      for (const el of document.querySelectorAll('.number,.digits')) el.textContent = '314159'
      for (const el of document.querySelectorAll('input#invite')) el.value = 'https://…/join/#••••'
      for (const el of document.querySelectorAll('select option'))
        el.textContent = el.textContent.replace(/\d+\.\d+\.\d+\.\d+/g, '192.0.2.1')
    })
    await p.screenshot({ path: dir + name + '-' + locale + '.png', animations: 'disabled' })
  }
  try {
    const host = await open()
    await shot(host, 'home')
    if (locale === 'en') {
      const ninja = await host.locator('.ninja').evaluate((el) => el.outerHTML)
      writeFileSync(
        dir + 'ninja.svg',
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="25 47 278 178">' + ninja + '</svg>\n',
      )
    }
    await press(host, text('Create room', 'Crear sala'))
    await press(host, text('Practice deck', 'Presentación de práctica'))
    await host.locator('select').selectOption({ index: 1 })
    await shot(host, 'target')
    await press(host, text('Create room', 'Crear sala'))
    const code = await host.locator('code').innerText({ timeout: 16000 })
    const guest = await open()
    await press(guest, text('Join a room', 'Unirme a una sala'))
    await guest.locator('#name').fill('Alex')
    await guest.locator('#invite').fill(code)
    await shot(guest, 'join')
    await press(guest, text('Join', 'Unirme'))
    const number = await guest.locator('.digits').innerText({ timeout: 14000 })
    await expect(host.locator('.person')).toContainText(number)
    await shot(guest, 'verify')
    await shot(host, 'room')
    await press(host, text('Admit Alex', 'Admitir a Alex'))
    await press(host, text('Lock room', 'Bloquear acceso'))
    const next = apps[0].waitForEvent('window')
    await press(host, text('Start presentation', 'Iniciar presentación'))
    const deck = await next
    await expect(deck.locator('html')).toHaveAttribute('lang', locale)
    await expect(guest.locator('.clicker')).toBeEnabled()
    await apps[0].evaluate(({ app }) => app.focus({ steal: true }))
    await (await apps[0].browserWindow(deck)).evaluate((w) => w.focus())
    await guest.locator('.clicker').evaluate((el) => el.click())
    await expect(deck.locator('.pageNumber')).toHaveText('2 / 4')
    await expect(guest.locator('.signal')).toContainText('1 clic')
    await expect(guest.locator('.clicker')).toBeEnabled()
    await shot(guest, 'remote')
    await shot(host, 'host')
    await press(guest, text('Settings', 'Preferencias'))
    await press(guest, text('Dark', 'Oscuro'))
    await shot(guest, 'settings')
    await press(guest, text('Done', 'Listo'))
    await shot(guest, 'dark')
    await press(host, text('Close room', 'Cerrar sala'))
  } finally {
    for (const app of apps) await app.close()
  }
}
capture('en')
  .then(() => capture('es'))
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
