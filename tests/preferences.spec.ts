import { test, expect, _electron as electron } from '@playwright/test'

test('settings persist and Share prepares a private email draft or WhatsApp invitation', async () => {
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
    const picker = (name: string) => page.getByRole('combobox', { name, exact: true })
    await expect(picker('Go back')).toHaveValue('auto')
    await picker('Go back').selectOption('swipe')
    const effect = picker('Click effect')
    await expect(effect).toHaveValue('alternate', { timeout: 1200 })
    await effect.selectOption('kunai')
    const theme = picker('Theme')
    await expect(theme).toHaveValue('system', { timeout: 1500 })
    await theme.click()
    await expect(theme.locator('option:checked')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(theme).toBeFocused()
    await expect(theme).toHaveValue('system')
    await theme.click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(theme).toHaveValue('light')
    await picker('Language').click()
    await page.getByRole('option', { name: 'Español' }).click()
    await expect(picker('Tema')).toHaveValue('light')
    await button('Listo').click()
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('permissions')
      ipcMain.handle('permissions', () => ({
        screen: true,
        accessibility: true,
        wayland: false,
        addresses: [],
      }))
    })
    await page.reload()
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
    await button('Preferencias').click()
    await expect(picker('Retroceder')).toHaveValue('swipe')
    await expect(picker('Efecto de clic')).toHaveValue('kunai')
    await expect(picker('Efecto de clic').locator('option')).toHaveCount(4)
    await button('Listo').click()
    await expect(button('Continuar')).toHaveCount(0)
    await button('Crear sala').click()
    await page.getByLabel('Conexión').selectOption({ index: 1 })
    await button('Crear sala').click()
    const code = await page.locator('code').innerText({ timeout: 15000 })
    await button('Elegir destino').click()
    await button('Presentación de práctica').click()
    await button('Compartir').click()
    await button('Preferencias').click()
    await picker('Idioma').selectOption('en')
    await picker('Theme').selectOption('dark')
    await button('Done').click()
    await expect(page.locator('code')).toHaveText(code)
    await expect(button('Generate QR')).toHaveCount(0)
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
    await button('Share').click()
    await button('Share via WhatsApp').click()
    const opened = () => app.evaluate(() => (globalThis as any).opened)
    await expect.poll(opened).toBe('whatsapp://send?text=' + encodeURIComponent(code))
    await app.evaluate(({ shell }) => {
      shell.openExternal = async (url) => {
        if (url.startsWith('whatsapp:')) throw Error('missing')
        ;(globalThis as any).opened = url
      }
    })
    await button('Share').click()
    await button('Share via WhatsApp').click()
    await expect.poll(opened).toBe('https://web.whatsapp.com/')
    expect(await app.evaluate(() => (globalThis as any).copied)).toBe(code)
    await button('Share').click()
    await expect(button('Generate QR')).toHaveCount(0)
    await button('Share via email').click()
    await expect.poll(opened).toMatch(/^mailto:\?/)
    const draft = new URL(await opened())
    expect(draft.pathname).toBe('')
    expect(draft.searchParams.get('subject')).toBe('ShadowClick invitation')
    expect(draft.searchParams.get('body')).toContain(code)
    expect(draft.hash).toBe('')
    expect([...draft.searchParams.keys()]).toEqual(['subject', 'body'])
    await app.evaluate(({ shell }) => {
      shell.openExternal = async () => {
        throw Error('no mail client')
      }
    })
    await button('Share').click()
    await button('Share via email').click()
    await expect(page.locator('.serverHint')).toContainText('Copy the link')
    await button('Lock room').click()
    await expect(button('Share')).toHaveCount(0)
    await expect(button('Share via WhatsApp')).toHaveCount(0)
    expect(await page.evaluate(() => [innerWidth, innerHeight])).toEqual([328, 464])
  } finally {
    await app.close()
  }
})

test('pickers fit the app, including long network lists, and leave room creation usable', async ({}, info) => {
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=es'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
  try {
    const page = await app.firstWindow()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Continuar').click()
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('permissions')
      ipcMain.handle('permissions', () => ({
        addresses: Array.from({ length: 12 }, (_, i) => '192.0.2.' + (101 + i)),
      }))
    })
    await button('Crear sala').click()
    const connection = page.getByLabel('Conexión')
    await expect(connection.locator('option')).toHaveCount(13)
    for (const mode of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: mode })
      for (const name of ['Conexión', 'Idioma', 'Tema']) {
        if (name === 'Idioma') await button('Preferencias').click()
        const select = page.getByRole('combobox', { name, exact: true })
        await expect(select).toHaveCSS('appearance', 'base-select', { timeout: 1000 })
        await select.click()
        const active = select.locator('option:checked')
        await expect(active).toBeInViewport({ ratio: 1 })
        await expect(active.locator('svg.tick')).toBeVisible()
        await page.mouse.move(2, 2)
        await page.screenshot({ path: info.outputPath(mode + '-' + name + '.png') })
        await page.keyboard.press('Escape')
        await expect(select).toBeFocused()
        await expect(active).toBeHidden()
      }
      await button('Listo').click()
    }
    await connection.click()
    await page.keyboard.press('End')
    await expect(connection.locator('option').last()).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Enter')
    await expect(connection).toHaveValue('192.0.2.112')
    await expect(page.locator('.networkHint')).toContainText('Solo en tu red')
    await expect(button('Crear sala')).toBeEnabled()
    expect(await page.locator('main').evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
  } finally {
    await app.close()
  }
})
