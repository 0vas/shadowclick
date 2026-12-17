import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
const site = process.env.GUIDE_ROOT ? resolve(process.env.GUIDE_ROOT, '..') : resolve('web')

test('The site opens the guide without forwarding old room data', async ({ page }) => {
  const base = 'https://0vas.github.io/shadowclick/'
  await page.route('**/*', (route) =>
    route.request().url() === base + 'docs/'
      ? route.fulfill({ contentType: 'text/html', body: '<title>Guide</title>' })
      : route.fulfill({ path: resolve(site, 'index.html'), contentType: 'text/html' }),
  )
  await page.goto(base + '#join=' + 'a'.repeat(22))
  await expect(page).toHaveURL(base + 'docs/')
  await expect(page).toHaveTitle('Guide')
})

test('La página elimina la clave de la barra y abre solo la app con un gesto', async ({ page }) => {
  const base = 'https://0vas.github.io/shadowclick/join/'
  const token = 'one-two.trycloudflare.com/' + 's'.repeat(22) + '.' + 'a'.repeat(64)
  await page.route('**/*', (route) =>
    route.fulfill({ path: resolve(site, 'join/index.html'), contentType: 'text/html' }),
  )
  await page.goto(base + '#' + token)
  await expect(page).toHaveURL(base)
  await expect(page.getByRole('link', { name: 'Abrir ShadowClick' })).toHaveAttribute(
    'href',
    'shadowclick://join/#' + token,
  )
  await page.goto(base + '#evil.example.org/' + token)
  await page.reload()
  await expect(page.getByRole('link')).toHaveCount(0)
})
test('La página de invitación abre el túnel alternativo como sala de Internet', async ({
  page,
}) => {
  const token = 'sample.app.lhr.life/' + 's'.repeat(22) + '.' + 'a'.repeat(64)
  await page.route('**/*', (route) =>
    route.fulfill({ path: resolve(site, 'join/index.html'), contentType: 'text/html' }),
  )
  await page.goto('https://0vas.github.io/shadowclick/join/#' + token)
  await expect(page.getByRole('link')).toHaveAttribute('href', 'shadowclick://join/#' + token, {
    timeout: 900,
  })
  await expect(page.getByText(/por Internet/)).toBeVisible()
})
