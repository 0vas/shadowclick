import { test, expect, _electron as electron } from '@playwright/test'
import { generateKeyPairSync } from 'node:crypto'
const { bundle } = require('../scripts/ui-release.cjs')

test('signed UI applies in the same window and process, keeping language and theme', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=en'],
    env: {
      ...process.env,
      SHADOWCLICK_TEST: '1',
      SHADOWCLICK_TEST_KEY: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    },
  })
  try {
    const page = await app.firstWindow()
    const pid = app.process().pid
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Settings').click()
    await page.getByRole('combobox', { name: 'Language' }).selectOption('es')
    await page.getByRole('combobox', { name: 'Tema' }).selectOption('dark')
    await app.evaluate(
      (_, raw) => {
        globalThis.fetch = async (url) =>
          String(url) === 'https://api.github.com/repos/0vas/shadowclick/releases/latest'
            ? Response.json({ tag_name: 'v9.1.0', assets: [{ name: 'ShadowClick-ui.json' }] })
            : new Response(raw)
      },
      bundle('dist', '9.1.0', privateKey),
    )
    await button('Buscar actualizaciones').click()
    await button('Actualizar a 9.1.0').click()
    await expect(page.getByText('Actualización instalada.')).toBeVisible()
    await expect(page.getByText('ShadowClick 9.1.0')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(app.process().pid).toBe(pid)
    expect(app.windows()).toHaveLength(1)
    await button('Buscar actualizaciones').click()
    await expect(page.getByText('Ya tienes la última versión.')).toBeVisible()
  } finally {
    await app.close()
  }
})

test('a signed renderer that never starts rolls back without restarting', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const { sign } = require('node:crypto')
  const { runtime } = require('../desktop/updates.cjs')
  const payload = JSON.stringify({
    product: 'ShadowClick',
    runtime,
    version: '9.2.0',
    files: {
      'index.html': Buffer.from('<html><body>Broken</body></html>').toString('base64'),
      'practice.html': 'YQ==',
      'tray.png': 'YQ==',
    },
  })
  const signature = sign(null, Buffer.from(payload), privateKey).toString('base64')
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=en'],
    env: {
      ...process.env,
      SHADOWCLICK_TEST: '1',
      SHADOWCLICK_TEST_KEY: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    },
  })
  try {
    const page = await app.firstWindow()
    const pid = app.process().pid
    await app.evaluate((_, raw) => {
      globalThis.fetch = async (url) =>
        String(url) === 'https://api.github.com/repos/0vas/shadowclick/releases/latest'
          ? Response.json({ tag_name: 'v9.2.0', assets: [{ name: 'ShadowClick-ui.json' }] })
          : new Response(raw)
    }, JSON.stringify({ payload, signature }))
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Settings').click()
    await button('Check for updates').click()
    await button('Update to 9.2.0').click()
    await expect(page.getByText('Broken')).toBeVisible()
    await expect(page.getByText('Could not apply the update.')).toBeVisible({ timeout: 17000 })
    expect(app.process().pid).toBe(pid)
  } finally {
    await app.close()
  }
})

test('a signed desktop update downloads and restarts from Settings, with retry on failure', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=en'],
    env: {
      ...process.env,
      SHADOWCLICK_TEST: '1',
      SHADOWCLICK_TEST_KEY: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    },
  })
  try {
    const page = await app.firstWindow()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const file = { size: 10, sha512: Buffer.alloc(64).toString('base64') }
    const raw = bundle('dist', '9.3.0', privateKey, { darwin: file, linux: file, win32: file })
    await app.evaluate(({ app }, raw) => {
      globalThis.fetch = async (url) =>
        String(url) === 'https://api.github.com/repos/0vas/shadowclick/releases/latest'
          ? Response.json({ tag_name: 'v9.3.0', assets: [{ name: 'ShadowClick-ui.json' }] })
          : new Response(raw)
      const req = process
        .getBuiltinModule('module')
        .createRequire(app.getAppPath() + '/package.json')
      const engine = req('electron-updater').autoUpdater
      let attempt = 0
      engine.checkForUpdates = async () => ({
        isUpdateAvailable: true,
        updateInfo: { version: '9.3.0' },
        cancellationToken: { cancel: () => (globalThis as any).finishDownload([]) },
      })
      engine.downloadUpdate = async () => {
        if (++attempt === 1) throw Error('interrupted')
        engine.emit('download-progress', { percent: 57 })
        await new Promise((resolve) => {
          ;(globalThis as any).finishDownload = resolve
        })
      }
      engine.quitAndInstall = (...args: unknown[]) => {
        ;(globalThis as any).installArgs = args
      }
    }, raw)
    await button('Settings').click()
    await button('Check for updates').click()
    const action = button('Update & restart · 9.3.0')
    await expect(action).toBeVisible({ timeout: 1800 })
    const overflow = () => page.locator('dialog').evaluate((d) => d.scrollHeight - d.clientHeight)
    expect(await overflow()).toBe(0)
    await action.click()
    await expect(page.getByText('Update failed. Try again.')).toBeVisible()
    await page.getByRole('combobox', { name: 'Language' }).selectOption('es')
    const retry = button('Actualizar y reiniciar · 9.3.0')
    await retry.click()
    await expect(page.getByText('Descargando… 57%')).toBeVisible()
    await expect(button('Descargando… 57%')).toBeDisabled()
    expect(await overflow()).toBe(0)
    await expect(button('Cancelar descarga')).toBeEnabled()
    expect(await app.evaluate(() => (globalThis as any).installArgs)).toBeUndefined()
    await button('Cancelar descarga').click()
    await expect(retry).toBeEnabled()
    expect(await app.evaluate(() => (globalThis as any).installArgs)).toBeUndefined()
    await retry.click()
    await expect(button('Descargando… 57%')).toBeVisible()
    await app.evaluate(() => (globalThis as any).finishDownload([]))
    await expect
      .poll(() => app.evaluate(() => (globalThis as any).installArgs))
      .toEqual([true, true])
  } finally {
    await app.close()
  }
})

test('electron-updater rejects a corrupted download and stages only matching bytes', async () => {
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
  try {
    const result = await app.evaluate(async ({ app }) => {
      const req = process
        .getBuiltinModule('module')
        .createRequire(app.getAppPath() + '/package.json')
      const { install } = req('./desktop/installer.cjs')
      const engine = req('electron-updater').autoUpdater
      const body = Buffer.from('ShadowClick update fixture')
      const hash = req('node:crypto').createHash('sha512').update(body).digest('base64')
      const path = req('node:path')
      const files = req('node:fs')
      const cache = app.getPath('userData')
      Object.defineProperty(engine.app, 'baseCachePath', { value: cache })
      engine.forceDevUpdateConfig = true
      if (process.platform === 'linux') process.env.APPIMAGE = path.join(cache, 'test.AppImage')
      let restarts = 0
      engine.quitAndInstall = () => {
        restarts++
      }
      let corrupt = true
      const server = req('node:http').createServer((_: unknown, res: any) => {
        res.setHeader('Content-Length', body.length)
        res.end(corrupt ? Buffer.alloc(body.length) : body)
      })
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
      const ext =
        process.platform === 'darwin' ? 'zip' : process.platform === 'win32' ? 'exe' : 'AppImage'
      const url = 'http://127.0.0.1:' + server.address().port + '/test.' + ext
      const info = { version: '99.0.0', files: [{ url, sha512: hash, size: body.length }] }
      try {
        let rejected = false
        try {
          await install(
            engine,
            info,
            () => true,
            () => {},
          )
        } catch {
          rejected = true
        }
        const before = restarts
        corrupt = false
        await install(
          engine,
          info,
          () => true,
          () => {},
        )
        const file = engine.downloadedUpdateHelper.file
        return {
          rejected,
          before,
          restarts,
          bytesMatch: file.startsWith(cache) && files.readFileSync(file).equals(body),
        }
      } finally {
        engine.closeServerIfExists?.()
        server.close()
      }
    })
    expect(result).toEqual({ rejected: true, before: 0, restarts: 1, bytesMatch: true })
  } finally {
    await app.close()
  }
})
