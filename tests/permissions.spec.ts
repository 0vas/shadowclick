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
      window.desktop!.prepare({ scope: 'app', url: '', practice: false }),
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
