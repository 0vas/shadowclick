import { test, expect, _electron as electron } from '@playwright/test'

test('macOS vuelve a comprobar ambos permisos con Ajustes abierto y refleja una revocación', async ({}, info) => {
  test.skip(process.platform !== 'darwin')
  const instance = await electron.launch({
    args: ['.', '--shadowclick-language=es'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
  try {
    const page = await instance.firstWindow()
    await instance.evaluate(({ systemPreferences }) => {
      const state = globalThis as any
      state.access = { screen: false, ax: false, requests: 0 }
      systemPreferences.getMediaAccessStatus = () => (state.access.screen ? 'granted' : 'denied')
      systemPreferences.isTrustedAccessibilityClient = (prompt) => {
        if (prompt) state.access.requests++
        return state.access.ax
      }
    })
    await page.reload()
    const screen = page.locator('.permission').first()
    const ax = page.locator('.permission').last()
    await expect(screen).toContainText('Sin acceso')
    await instance.evaluate(() => {
      ;(globalThis as any).access.screen = true
    })
    await expect(screen).toContainText('Permitido', { timeout: 3500 })
    await instance.evaluate(() => {
      ;(globalThis as any).access.screen = false
    })
    await expect(screen).toContainText('Sin acceso')
    await expect(ax).toContainText('Sin acceso')
    await page.getByRole('button', { name: '¿Ya los activaste?' }).click()
    await expect(page.getByText(/quita ShadowClick/i)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reiniciar ShadowClick' })).toBeVisible()
    await page.screenshot({ path: info.outputPath('ayuda.png'), scale: 'css' })
    expect(await page.locator('main').evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
    await page.getByRole('button', { name: 'Volver' }).click()
    await instance.evaluate(() => {
      ;(globalThis as any).access.screen = true
    })
    await expect(screen).toContainText('Permitido', { timeout: 3500 })
    await expect(ax).toContainText('Sin acceso')
    await expect(screen.locator('.granted')).toHaveText('Permitido')
    const message = await page.evaluate(() =>
      window.desktop!.prepare({ scope: 'app', id: 'window:123:0' }),
    )
    expect(message).toContain('Accesibilidad')
    expect(message).not.toContain('Grabación')
    await instance.evaluate(() => {
      ;(globalThis as any).access.ax = true
    })
    await expect(ax).toContainText('Permitido', { timeout: 3500 })
    await expect(page.getByRole('button', { name: 'Solicitar permisos' })).toHaveCount(0)
    await instance.evaluate(() => {
      ;(globalThis as any).access.screen = false
    })
    await expect(screen).toContainText('Sin acceso', { timeout: 3500 })
    await expect(ax).toContainText('Permitido')
    await page.screenshot({ path: info.outputPath('revisar.png'), scale: 'css' })
    expect(await page.locator('main').evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
    expect(await instance.evaluate(() => (globalThis as any).access.requests)).toBe(0)
    await page.getByRole('button', { name: 'Continuar' }).click()
    await expect(page.getByRole('button', { name: 'Crear sala' })).toBeVisible()
  } finally {
    await instance.close()
  }
})

test('solo explica permisos la primera vez o si faltan al volver a abrir', async () => {
  const app = await electron.launch({
    args: ['.', '--shadowclick-language=es'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
  try {
    const page = await app.firstWindow()
    const intro = page.getByRole('heading', { name: 'Permisos del equipo' })
    const home = page.getByRole('button', { name: 'Crear sala' })
    await expect(intro).toBeVisible()
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('permissions')
      ipcMain.handle('permissions', () => {
        const missing = Reflect.get(globalThis, 'missingPermission')
        if (missing === 'error') throw Error('Access unavailable')
        return {
          screen: missing !== 'screen',
          accessibility: missing !== 'accessibility',
          wayland: missing === 'wayland',
          addresses: [],
        }
      })
    })
    await page.reload()
    await expect(home).toBeVisible({ timeout: 2500 })
    await expect(intro).toHaveCount(0)
    for (const missing of ['screen', 'accessibility', 'error']) {
      await app.evaluate((_, value) => Reflect.set(globalThis, 'missingPermission', value), missing)
      await page.reload()
      await expect(intro).toBeVisible()
      await page.getByRole('button', { name: 'Continuar' }).click()
      await expect(home).toBeVisible()
    }
    // Wayland limits hosting but does not require the guest to grant a permission.
    await app.evaluate(() => Reflect.set(globalThis, 'missingPermission', 'wayland'))
    await page.reload()
    await expect(home).toBeVisible({ timeout: 2000 })
    await app.evaluate(() => Reflect.deleteProperty(globalThis, 'missingPermission'))
    await page.reload()
    await expect(home).toBeVisible()
  } finally {
    await app.close()
  }
})
