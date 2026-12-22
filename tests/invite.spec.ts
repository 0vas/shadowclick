import { test, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
import { resolve } from 'node:path'
import { joinPage } from './join-page'
const base = 'https://0vas.github.io/shadowclick/'
const token = 'one-two.trycloudflare.com/' + 's'.repeat(22) + '.' + 'a'.repeat(64)

test.use({ locale: 'es-PE', viewport: { width: 360, height: 720 }, hasTouch: true })
test('The site opens the guide without forwarding old room data', async ({ page }) => {
  await page.route('**/*', (route) =>
    route.request().url() === base + 'docs/'
      ? route.fulfill({ contentType: 'text/html', body: '<title>Guide</title>' })
      : route.fulfill({ path: resolve('web/index.html'), contentType: 'text/html' }),
  )
  await page.goto(base + '#join=' + 'a'.repeat(22))
  await expect(page).toHaveURL(base + 'docs/')
  await expect(page).toHaveTitle('Guide')
})

test('mobile invitation is private until a gesture, renders its QR locally and keeps desktop access', async ({
  page,
}) => {
  const calls: string[] = []
  page.on('request', (r) => calls.push(r.url()))
  page.on('websocket', (r) => calls.push(r.url()))
  await joinPage(page, token)
  await expect(page).toHaveURL(base + 'join/')
  await expect(page.getByRole('link', { name: 'Abrir ShadowClick' })).toHaveAttribute(
    'href',
    'shadowclick://join/#' + token,
  )
  const join = page.getByRole('button', { name: 'Unirme desde el navegador' })
  await expect(join).toBeDisabled()
  await page.getByLabel('Tu nombre').fill('Lucía')
  await expect(join).toBeEnabled()
  await page.getByRole('button', { name: 'Mostrar QR' }).tap()
  await page.getByRole('button', { name: 'Toca la shuriken para ver el QR' }).tap()
  await expect(page.getByRole('img', { name: 'QR de la sala' })).toBeVisible()
  await page.getByRole('button', { name: 'Volver' }).tap()
  await expect(join).toBeVisible()
  expect(
    calls.every(
      (url) => url.startsWith(base + 'join/') && !url.includes(token) && !url.includes('.wasm'),
    ),
  ).toBe(true)
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth && !localStorage.length),
  ).toBe(true)
})

test('LAN invitations stay desktop-only and malicious hosts never get an app link', async ({
  page,
}) => {
  await joinPage(page, token.replace('one-two.trycloudflare.com', '192.168.0.2'))
  await expect(page.getByText(/red local/)).toBeVisible()
  await expect(page.getByRole('link')).toHaveCount(1)
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0)
  await page.goto(base + 'join/#evil.example.org/' + token)
  await expect(page.getByText(/incompleta/)).toBeVisible()
  await expect(page.getByRole('link')).toHaveCount(0)
})

test('alternate Internet tunnel and English mobile browser', async ({ browser }) => {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 320, height: 568 } })
  await joinPage(page, token.replace('one-two.trycloudflare.com', 'sample.app.lhr.life'))
  await expect(page.getByRole('button', { name: 'Join in browser' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open ShadowClick' })).toHaveCount(1)
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
  await page.close()
})

test('a new invitation pasted into the same tab replaces the previous room', async ({ page }) => {
  await joinPage(page, '')
  await expect(page.getByText(/incompleta/)).toBeVisible()
  await page.goto(base + 'join/#' + token)
  await expect(page.getByLabel('Tu nombre')).toBeVisible({ timeout: 2000 })
  await expect(page).toHaveURL(base + 'join/')
})

test('a restricted browser explains how to switch browsers and keeps the link accessible', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(window, 'WebAssembly', { value: undefined }))
  await joinPage(page, token)
  await expect(page.getByText(/Safari o Chrome/)).toBeVisible({ timeout: 2000 })
  await expect(page.getByRole('button', { name: 'Copiar enlace' })).toBeVisible()
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0)
})

test('Shuriken turns into the same room QR on phones and wide screens', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await joinPage(page, token)
  await page.getByRole('button', { name: 'Mostrar QR' }).tap()
  const canvas = page.locator('canvas')
  const qr = page.getByRole('img', { name: 'QR de la sala' })
  const reveal = page.getByRole('button', { name: 'Toca la shuriken para ver el QR' })
  const restore = page.getByRole('button', { name: 'Toca para ver la shuriken' })
  await expect(canvas).toHaveAttribute('data-scene', 'shuriken', { timeout: 10000 })
  await expect(qr).toHaveCount(0)
  for (const [width, height] of [
    [360, 720],
    [1440, 860],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await expect(reveal).toBeVisible()
    await page.screenshot({ path: info.outputPath('shuriken-' + width + '.png') })
    await reveal.tap()
    await expect(qr).toBeVisible({ timeout: 500 })
    await expect(canvas).toHaveAttribute('data-scene', 'qr')
    expect(
      await page.evaluate(() => document.querySelector('.roomScan')!.scrollHeight <= innerHeight),
    ).toBe(true)
    const square = await qr.boundingBox()
    const png = PNG.sync.read(await qr.screenshot())
    expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(
      base + 'join/#' + token,
    )
    expect(square!.width).toBeGreaterThanOrEqual(188)
    expect(square!.y + square!.height).toBeLessThan(height)
    expect(Math.abs(square!.x + square!.width / 2 - width / 2)).toBeLessThan(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('scene-' + width + '.png') })
    await restore.tap()
    await expect(qr).toHaveCount(0)
  }
  await page.keyboard.press('Escape')
  await expect(canvas).toHaveCount(0)
})

test('the branded QR scans at compact size without WebGL for both tunnel providers', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const normal = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: any[]) {
      return args[0] === 'webgl2' ? null : Reflect.apply(normal, this, args)
    } as typeof normal
  })
  await page.setViewportSize({ width: 248, height: 568 })
  for (const host of [
    'example.app.lhr.life',
    'one-two.trycloudflare.com',
    'a-long-example-tunnel.trycloudflare.com',
  ]) {
    const room = token
      .replace('one-two.trycloudflare.com', host)
      .replace('a'.repeat(64), 'e3a24576b983f0cd'.repeat(4))
    await joinPage(page, room)
    await page.getByRole('button', { name: 'Mostrar QR' }).tap()
    const qr = page.getByRole('img', { name: 'QR de la sala' })
    await expect(qr).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(qr.locator('.qrShuriken')).toBeVisible({ timeout: 500 })
    await expect(qr.locator('.qrEye')).toHaveCount(3)
    const png = PNG.sync.read(await qr.screenshot({ scale: 'css' }))
    expect(png.width).toBeLessThan(250)
    expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(
      base + 'join/#' + room,
    )
    await page.getByRole('button', { name: 'Volver' }).tap()
  }
})

test('a missing 3D bundle does not block the QR or discard the guest name', async ({ page }) => {
  await joinPage(page, token)
  await page.route('**/assets/stage-*.js', (route) => route.abort())
  await page.getByLabel('Tu nombre').fill('Lucía')
  await page.getByRole('button', { name: 'Mostrar QR' }).tap()
  const qr = page.getByRole('img', { name: 'QR de la sala' })
  await expect(qr).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  const png = PNG.sync.read(await qr.screenshot())
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(
    base + 'join/#' + token,
  )
  await page.getByRole('button', { name: 'Volver' }).tap()
  await expect(page.getByLabel('Tu nombre')).toHaveValue('Lucía')
})

test('the shuriken follows the dark theme and leaves the original private invitation intact', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: async (data: ShareData) => {
        Reflect.set(window, 'testShare', data.url)
      },
    })
  })
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await joinPage(page, token)
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  await tap('Mostrar QR')
  await expect(page.locator('canvas')).toHaveAttribute('data-scene', 'shuriken', { timeout: 10000 })
  await page.screenshot({ path: test.info().outputPath('dark.png') })
  await expect(page.locator('.roomScan')).toHaveCSS('background-color', 'rgb(28, 22, 41)')
  await expect(page.getByText(/Primavera|Otoño|Brisa|Flores/)).toHaveCount(0)
  await expect(page.locator('.roomScan .crest')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Activar sonido' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await tap('Toca la shuriken para ver el QR')
  await expect(page.getByRole('img', { name: 'QR de la sala' })).toBeVisible()
  await expect(page.locator('body')).not.toContainText(token)
  expect(await page.evaluate(() => Reflect.get(window, 'testShare'))).toBeUndefined()
  await page.screenshot({ path: test.info().outputPath('dark-qr.png') })
  await tap('Compartir')
  expect(await page.evaluate(() => Reflect.get(window, 'testShare'))).toEqual(
    base + 'join/#' + token,
  )
})
