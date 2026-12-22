// Run after npm run build. Isolated Electron profiles, sample previews and a disposable test deck. Set TEST_TUNNEL=1 for Internet.
const { _electron, expect } = require('@playwright/test')
const { writeFileSync } = require('node:fs')
const dir = 'docs/assets/'
const press = (page, name) => page.getByRole('button', { name, exact: true }).click()
async function capture(locale) {
  const text = (en, es) => (locale === 'en' ? en : es)
  const apps = []
  const open = async () => {
    const app = await _electron.launch({
      args: ['.', '--shadowclick-test-deck', '--shadowclick-language=' + locale],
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
      for (const el of document.querySelectorAll('.network option span'))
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
    // Never photograph other apps or include real window titles in the guide.
    const { Resvg } = require('@resvg/resvg-js')
    const previews = [
      [
        'Orbit · Keynote',
        '<rect width="320" height="180" fill="#211539"/><circle cx="243" cy="91" r="64" fill="#884df9"/><ellipse cx="242" cy="90" rx="94" ry="28" transform="rotate(-32 242 90)" stroke="#ffdabc" stroke-width="5" fill="none"/><text x="20" y="106" font-family="Arial" font-weight="bold" font-size="50" fill="#fff0db">Orbit</text>',
      ],
      [
        text('Notes', 'Notas'),
        '<rect width="320" height="180" fill="#fff5dd"/><rect width="320" height="20" fill="#ffc554"/><path stroke="#64477e" stroke-width="8" d="M24 52h120M24 84h250M24 108h200M24 132h230"/>',
      ],
    ].map(([name, shape], i) => ({
      name,
      id: i ? 'notes' : 'fixture',
      image:
        'data:image/png;base64,' +
        new Resvg(
          '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">' + shape + '</svg>',
        )
          .render()
          .asPng()
          .toString('base64'),
    }))
    await apps[0].evaluate(({ ipcMain }, shots) => {
      ipcMain.removeHandler('sources')
      ipcMain.handle('sources', () => shots)
    }, previews)
    await press(host, text('Create room', 'Crear sala'))
    const secret = require('node:crypto').randomBytes(8).toString('hex')
    await shot(host, 'create')
    await host.getByRole('switch', { name: text('Add password', 'Agregar contraseña') }).click()
    await shot(host, 'protect')
    await host.locator('input[type=password]').fill(secret)
    if (!process.env.TEST_TUNNEL) await host.locator('select').selectOption({ index: 1 })
    await press(host, text('Create room', 'Crear sala'))
    const code = await host.locator('code').innerText({ timeout: 29000 })
    const guest = await open()
    await press(guest, text('Join a room', 'Unirme a una sala'))
    await guest.locator('#name').fill('Alex')
    await guest.locator('#invite').fill(code)
    await shot(guest, 'join')
    await press(guest, text('Join', 'Unirme'))
    await guest.locator('input[type=password]').waitFor({ timeout: 32000 })
    await shot(guest, 'password')
    await guest.locator('input[type=password]').fill(secret)
    await press(guest, text('Verify password', 'Verificar contraseña'))
    const number = await guest.locator('.digits').innerText({ timeout: 14000 })
    if (process.env.TEST_TUNNEL) await press(host, text('Manage speakers', 'Gestionar ponentes'))
    await expect(host.locator('.person')).toContainText(number)
    await shot(guest, 'verify')
    await shot(host, 'room')
    await press(host, text('Admit Alex', 'Admitir a Alex'))
    await press(host, text('Choose target', 'Elegir destino'))
    await press(host, 'Orbit · Keynote')
    await shot(host, 'target')
    await press(host, text('Share', 'Compartir'))
    await press(host, text('Lock room', 'Bloquear acceso'))
    const next = apps[0].waitForEvent('window')
    await press(host, text('Start presentation', 'Iniciar presentación'))
    const deck = await next
    await expect(deck.locator('html')).toHaveAttribute('lang', locale)
    await expect(guest.locator('.clicker')).toBeEnabled()
    // Capture the live controls before the first click. Native click delivery is tested in smoke.cjs and wan/.
    await shot(guest, 'remote')
    await shot(host, 'host')
    await press(guest, text('Compact mode', 'Modo compacto'))
    await expect.poll(() => guest.evaluate(() => innerHeight)).toBe(54)
    await shot(guest, 'compact')
    await press(guest, text('Expand remote', 'Expandir mando'))
    await press(guest, text('Settings', 'Preferencias'))
    const theme = guest.getByLabel(text('Theme', 'Tema'))
    await theme.selectOption('dark')
    await theme.click()
    await shot(guest, 'settings')
    await guest.keyboard.press('Escape')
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
