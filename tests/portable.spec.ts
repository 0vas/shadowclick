import { test, expect, chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { readFileSync } from 'node:fs'
test('el mando local funciona sin instalar, rechaza enlaces externos y no consulta servicios al abrir', async () => {
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version
  const browser = await chromium.launch({ executablePath: process.env.CHROME_TEST })
  try {
    const p = await browser.newPage()
    const calls: string[] = []
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) calls.push(r.url())
    })
    p.on('websocket', () => calls.push('socket'))
    await p.goto(pathToFileURL(path.resolve('release/ShadowClick-Mando-' + version + '.html')).href)
    expect(
      await p.evaluate(async () => {
        await window.shadowReady
        return typeof window.shadowConnect
      }),
    ).toBe('function')
    await expect(p.getByLabel('Enlace de sala')).toHaveAttribute(
      'placeholder',
      'Pega la invitación completa',
      { timeout: 1000 },
    )
    await p.getByLabel('Tu nombre').fill('Prueba', { timeout: 2500 })
    await p
      .getByLabel('Enlace de sala')
      .fill(
        'https://0vas.github.io/shadowclick/join/#untrusted.example/' +
          'x'.repeat(22) +
          '.' +
          'f'.repeat(64),
      )
    await p.getByRole('button', { name: 'Unirme', exact: true }).click()
    await expect(p.getByRole('alert')).toContainText('Internet')
    expect(calls).toEqual([])
  } finally {
    await browser.close()
  }
})
