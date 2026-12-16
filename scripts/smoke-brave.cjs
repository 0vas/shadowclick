// Opt-in macOS test. Moves the pointer over an isolated Brave profile and sends real room clicks.
const { chromium, expect, _electron } = require('@playwright/test')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, readFileSync, existsSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { randomUUID } = require('node:crypto')
const path = require('node:path')
const assert = require('node:assert/strict')
const ffi = require('koffi')
const cg = ffi.load('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics')
const pt = ffi.struct({ x: 'double', y: 'double' })
const move = cg.func('CGWarpMouseCursorPosition', 'int', [pt])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const dir = mkdtempSync(path.join(tmpdir(), 'sc-brave-'))
async function run() {
  const appPath = process.argv[2] || '/Applications/ShadowClick.app'
  const title = 'SC test ' + randomUUID().slice(0, 8)
  let br, host, page, deck, guestApp, browserGuest
  const press = (page, name) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 3500 })
  const clicker = async (guest) =>
    guest.locator('.clicker:enabled').evaluate((b) => b.click(), undefined, { timeout: 12000 })
  const fullscreen = !!process.env.TEST_FULLSCREEN
  const internet = !!process.env.TEST_TUNNEL
  try {
    execFileSync('/usr/bin/open', [
      '-n',
      '-g',
      appPath,
      '--args',
      '--shadowclick-language=es',
      '--user-data-dir=' + dir,
      '--remote-debugging-port=0',
    ])
    const portfile = dir + '/DevToolsActivePort'
    await expect.poll(() => existsSync(portfile), { timeout: 9000 }).toBe(true)
    const [port, url] = readFileSync(portfile, 'utf8').split('\n')
    host = await chromium.connectOverCDP('ws://127.0.0.1:' + port + url)
    const ctx = host.contexts()[0]
    page = ctx.pages()[0] || (await ctx.waitForEvent('page'))
    await page.waitForSelector('.access', { timeout: 4000 })
    const perms = await page.evaluate(async () => {
      const { screen, accessibility } = await window.desktop.permissions()
      return { screen, accessibility }
    })
    console.log(perms)
    assert(perms.screen && perms.accessibility)
    guestApp = await _electron.launch({
      executablePath: path.join(process.env.GUEST_APP || appPath, 'Contents/MacOS/ShadowClick'),
      args: ['--shadowclick-language=es', '--user-data-dir=' + dir + '/guest'],
    })
    const desktopGuest = await guestApp.firstWindow()
    let guest = desktopGuest
    await press(guest, 'Continuar')
    await press(guest, 'Unirme a una sala')
    if (process.env.PORTABLE) {
      assert(internet)
      // Keep a desktop window for switching Spaces. Only the HTML guest joins.
      browserGuest = await chromium.launch({
        executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      })
      guest = await browserGuest.newPage()
      await guest.goto(require('node:url').pathToFileURL(process.env.PORTABLE).href)
    }
    await guest.getByLabel('Tu nombre').fill('Prueba')
    await press(page, 'Continuar')
    await press(page, 'Crear sala')
    if (!internet) await page.getByLabel('Conexión').selectOption({ index: 1 })
    await desktopGuest.evaluate(() => window.desktop.minimize())
    br = await chromium.launch({
      headless: false,
      executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      args: [
        '--window-position=50,70',
        '--window-size=820,640',
        '--disable-background-networking',
        '--disable-sync',
        '--no-first-run',
        '--no-default-browser-check',
      ],
    })
    deck = await br.newPage({ viewport: null })
    await deck.setContent(
      '<title>' +
        title +
        '</title><body style="font-family:sans-serif;color:white;background:#562dc5;height:100vh;display:grid;place-content:center"><h1>ShadowClick · Prueba local</h1><p>Diapositiva <b>1</b></p><script>onclick=e=>{if(e.isTrusted)document.querySelector("b").textContent=String(Number(document.querySelector("b").textContent)+1)}</script></body>',
    )
    await deck.bringToFront()
    await sleep(600)
    if (fullscreen) {
      const remote = await deck.context().newCDPSession(deck)
      const { windowId } = await remote.send('Browser.getWindowForTarget')
      await remote.send('Browser.setWindowBounds', {
        windowId,
        bounds: { windowState: 'fullscreen' },
      })
      await sleep(1200)
      assert.equal(
        (await remote.send('Browser.getWindowBounds', { windowId })).bounds.windowState,
        'fullscreen',
      )
      // Bring the desktop Space forward, leaving the slide in another Space.
      await guestApp.evaluate(({ app, BrowserWindow }) => {
        const win = BrowserWindow.getAllWindows()[0]
        win.restore()
        win.show()
        app.focus({ steal: true })
      })
      await sleep(1200)
      assert(
        await guestApp.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows()[0].isFocused(),
        ),
      )
    }
    await press(page, 'Crear sala')
    await page.locator('code').waitFor({ timeout: 26000 })
    await press(page, 'Elegir destino')
    await press(page, 'Aplicación')
    if (fullscreen) {
      const item = page.locator('.source').filter({ hasText: title })
      await expect(item).toBeVisible({ timeout: 5500 })
      await expect(item.locator('img')).toHaveCount(1)
      await expect(item.locator('.spaceTag')).toHaveText('Otro espacio')
      console.log(
        'PASS fullscreen in another Space',
        (await item.locator('.appIcon').count()) ? 'icon' : 'preview',
      )

      if (process.env.PREVIEW_ONLY) return
    }
    await page.locator('.source').filter({ hasText: title }).click({ timeout: 5000 })
    await press(page, 'Compartir')
    const code = await page.locator('code').innerText({ timeout: 22000 })
    assert(code.startsWith('https://0vas.github.io/shadowclick/join/#'))
    console.log(
      'room',
      code.includes('.app.lhr.life')
        ? 'localhost.run'
        : code.includes('trycloudflare')
          ? 'Cloudflare'
          : 'local',
    )
    await guest.getByLabel(process.env.PORTABLE ? 'Enlace de sala' : 'Código de sala').fill(code)
    await press(guest, 'Unirme')
    const digits = await guest.locator('.digits').innerText({ timeout: 33000 })
    await expect(page.locator('.person')).toContainText(digits, { timeout: 9500 })
    await press(page, 'Admitir a Prueba')
    await press(page, 'Iniciar presentación')
    await expect(guest.locator('.clicker')).toBeEnabled({ timeout: 12000 })
    if (process.env.TEST_MINIMIZED) await page.evaluate(() => window.desktop.minimize())
    await sleep(650)
    console.log('guest approved')
    if (fullscreen) {
      const conn = await br.newBrowserCDPSession()
      const { processInfo } = await conn.send('SystemInfo.getProcessInfo')
      const pid = processInfo.find((p) => p.type === 'browser').id
      assert(Number.isInteger(pid))
      execFileSync(
        'swift',
        [
          '-e',
          'import AppKit; NSRunningApplication(processIdentifier:' +
            pid +
            ')?.activate(options:[.activateIgnoringOtherApps])',
        ],
        { stdio: 'ignore' },
      )
      await sleep(1700)
    }
    await deck.bringToFront()
    await expect
      .poll(() => deck.evaluate(() => document.hasFocus()), { timeout: 3000 })
      .toBeTruthy()
    const point = await deck.evaluate(() => ({
      x: Math.floor(screenX + outerWidth * 0.35),
      y: Math.floor(screenY + outerHeight * 0.57),
    }))
    const location = cg.func('CGEventGetLocation', pt, ['void *'])
    const event = cg.func('void *CGEventCreate(void *)')
    const release = ffi
      .load('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation')
      .func('void CFRelease(void *)')
    const cursor = () => {
      const e = event(null)
      try {
        return location(e)
      } finally {
        release(e)
      }
    }
    const send = async (target) => {
      assert(await target.evaluate(() => document.hasFocus()))
      assert.equal(move(point), 0)
      await sleep(120)
      const pos = cursor()
      assert(
        pos.x === point.x &&
          pos.y === point.y &&
          (await target.evaluate(() => document.hasFocus())),
      )
      await clicker(guest)
      await sleep(internet ? 2500 : 440)
      console.log(
        'status',
        await page.locator('.remote [role=status]').allTextContents(),
        await guest.locator('.remote [role=status]').allTextContents(),
        await target.evaluate(() => document.hasFocus()),
      )
    }
    const check = async (n) => {
      await expect(deck.locator('b')).toHaveText(String(n + 1), { timeout: 7000 })
      for (const p of [page, guest]) {
        await expect(p.locator('.signal')).toContainText(n + ' clic', { timeout: 9000 })
        assert(await p.locator('main').evaluate((el) => el.scrollHeight <= el.clientHeight))
      }
      console.log('PASS slide', n + 1, 'both counters', n)
    }
    await send(deck)
    await check(1)
    if (fullscreen) {
      await send(deck)
      await check(2)
      await press(page, 'Pausar clics')
      await expect(guest.locator('.clicker')).toBeDisabled()
      await press(page, 'Cerrar sala')
      return
    }
    const other = await br.newPage({ viewport: null })
    await other.setContent(
      '<title>Control de aislamiento</title><body style="height:100vh;background:#faf3e9"><h1>Segunda ventana</h1><b>0</b><script>onclick=()=>document.querySelector("b").textContent="1"</script></body>',
    )
    await other.bringToFront()
    await expect.poll(() => other.evaluate(() => document.hasFocus())).toBe(true)
    await send(other)
    await expect(page.getByText(/Clic bloqueado.*ventana/)).toBeVisible({ timeout: 8000 })
    await expect(
      guest.getByText(process.env.GUEST_APP ? /Clic bloqueado/ : /Clic bloqueado.*anfitrión/),
    ).toBeVisible({ timeout: 9000 })
    await expect(other.locator('b')).toHaveText('0')
    await check(1)
    console.log('PASS wrong window blocked')
    await other.close()
    await deck.bringToFront()
    await expect.poll(() => deck.evaluate(() => document.hasFocus())).toBe(true)
    await send(deck)
    await check(2)
    await expect(page.getByText(/Clic bloqueado/)).toHaveCount(0)
    await press(page, 'Pausar clics')
    await expect(guest.locator('.clicker')).toBeDisabled({ timeout: 9000 })
    await press(page, 'Cerrar sala')
    console.log('PASS pause and close')
  } finally {
    if (page) await page.evaluate(() => window.desktop.close()).catch(() => {})
    await browserGuest?.close()
    await guestApp?.close()
    await br?.close()
    await host?.close()
    await sleep(300)
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  }
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
