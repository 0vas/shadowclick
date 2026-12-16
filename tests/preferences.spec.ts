import { test, expect, _electron as electron } from '@playwright/test'

test('settings persist and WhatsApp prepares just the unlocked invitation', async () => {
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=en'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
  try {
    const page = await app.firstWindow()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await expect(button('Settings')).toBeVisible({ timeout: 3000 })
    await button('Settings').click()
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
    await button('Light').click()
    await button('Español').click()
    await button('Listo').click()
    await page.reload()
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
    await button('Continuar').click()
    await button('Crear sala').click()
    await page.getByLabel('Conexión').selectOption({ index: 1 })
    await button('Crear sala').click()
    const code = await page.locator('code').innerText({ timeout: 15000 })
    await button('Elegir destino').click()
    await button('Presentación de práctica').click()
    await button('Compartir').click()
    await button('Preferencias').click()
    await button('English').click()
    await button('Dark').click()
    await button('Done').click()
    await expect(page.locator('code')).toHaveText(code)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
    await app.evaluate(({ shell, clipboard }) => {
      shell.openExternal = async (url) => {
        ;(globalThis as any).opened = url
      }
      clipboard.writeText = async (text) => {
        ;(globalThis as any).copied = text
      }
    })
    await button('Share via WhatsApp').click()
    const opened = () => app.evaluate(() => (globalThis as any).opened)
    await expect.poll(opened).toBe('whatsapp://send?text=' + encodeURIComponent(code))
    await app.evaluate(({ shell }) => {
      shell.openExternal = async (url) => {
        if (url.startsWith('whatsapp:')) throw Error('missing')
        ;(globalThis as any).opened = url
      }
    })
    await button('Share via WhatsApp').click()
    await expect.poll(opened).toBe('https://web.whatsapp.com/')
    expect(await app.evaluate(() => (globalThis as any).copied)).toBe(code)
    await button('Lock room').click()
    await expect(button('Share via WhatsApp')).toHaveCount(0)
    expect(await page.evaluate(() => [innerWidth, innerHeight])).toEqual([328, 464])
  } finally {
    await app.close()
  }
})
