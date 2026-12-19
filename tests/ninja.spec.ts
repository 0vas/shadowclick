import { test, expect, _electron as electron } from '@playwright/test'

const open = (lang: string) =>
  electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=' + lang],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })

test('el ninja completa la secuencia sin cambiar de ventana y se puede volver a activar', async () => {
  const app = await open('es')
  try {
    const p = await app.firstWindow()
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.getByRole('button', { name: 'Continuar' }).click()
    const play = p.locator('.illustration')
    const action = p.getByRole('button', { name: 'Crear sala' })
    const bounds = await action.boundingBox()
    // Each star leaves the frame independently. Track releases, not a single frame.
    const stars = p.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const seen = new Set<Element>()
          const observer = new MutationObserver(() => {
            document.querySelectorAll('.shuriken').forEach((el) => seen.add(el))
            if (document.querySelector('.cutTrail')) {
              observer.disconnect()
              resolve(seen.size)
            }
          })
          observer.observe(document.querySelector('.wordmark')!, { childList: true, subtree: true })
        }),
    )
    await play.click()
    const scene = p.locator('.ninjaScene')
    await expect(scene).toBeVisible({ timeout: 1000 })
    await expect(scene.locator('.cutTrail').first()).toBeVisible({ timeout: 5200 })
    expect(await stars).toBe(3)
    await expect(scene.locator('.closeUp')).toBeVisible({ timeout: 3000 })
    await expect(scene).toHaveCount(0, { timeout: 3000 })
    await expect(p.getByText('Mando para presentaciones')).toBeVisible()
    expect(await action.boundingBox()).toEqual(bounds)
    await play.press('Enter')
    await expect(scene).toBeVisible()
    await action.click()
    await expect(scene).toHaveCount(0)
    await p.getByRole('button', { name: 'Inicio' }).click()
    await expect(scene).toHaveCount(0)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await play.click()
    await expect(p.getByText('Clic de prueba · 1')).toBeVisible()
    await expect(scene).toHaveCount(0)
  } finally {
    await app.close()
  }
})
for (const lang of ['en', 'es'])
  test('official website in ' + lang + ' without navigating away', async () => {
    const app = await open(lang)
    try {
      const p = await app.firstWindow()
      await app.evaluate(({ shell }) => {
        shell.openExternal = async (url) => {
          ;(globalThis as any).opened = url
        }
      })
      const es = lang === 'es'
      await p.getByRole('button', { name: es ? 'Continuar' : 'Continue' }).click()
      const link = p.locator('footer').getByRole('button', { name: es ? 'Sitio web' : 'Website' })
      await expect(link).toBeVisible({ timeout: 1000 })
      await link.click()
      await expect
        .poll(() => app.evaluate(() => (globalThis as any).opened))
        .toBe('https://0vas.github.io/shadowclick/docs/' + (es ? 'es/' : ''))
      expect(
        await p.evaluate(() => [
          innerWidth,
          innerHeight,
          document.querySelector('main')!.scrollHeight -
            document.querySelector('main')!.clientHeight,
        ]),
      ).toEqual([328, 464, 0])
      await expect(p.locator('.illustration')).toBeVisible()
    } finally {
      await app.close()
    }
  })
