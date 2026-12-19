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
          String(url).includes('api.github.com')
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
        String(url).includes('api.github.com')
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
