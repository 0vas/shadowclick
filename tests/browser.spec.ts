import { test, expect, chromium } from '@playwright/test'
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { createBridge } = createRequire(process.cwd() + '/tests/browser.spec.ts')('../desktop/tabs.cjs')
test('la pestaña vinculada admite dos avances con cambio de fragmento y se detiene al cambiar de pestaña', async ({}, info) => {
  test.skip(!process.env.TEST_EXTENSION, 'Requiere Chrome for Testing con extensiones')
  const dir = info.outputPath('fixture')
  cpSync('extension', dir, { recursive: true })
  const manifest = JSON.parse(readFileSync(dir + '/manifest.json', 'utf8'))
  expect(manifest.permissions).toEqual(['activeTab', 'scripting'])
  // An isolated test profile cannot click Chrome's toolbar to grant activeTab.
  // Only this temporary fixture is granted capture access. All web requests are intercepted.
  manifest.host_permissions = ['<all_urls>']
  writeFileSync(dir + '/manifest.json', JSON.stringify(manifest))
  const bridge = createBridge()
  const browser = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROME_TEST,
    channel: 'chromium',
    headless: true,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  try {
    await browser.route('**/*', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<title>Diapositivas</title><body style="height:100vh" onclick="location.hash=String(1+Number(location.hash.slice(1)))">Presentación</body>',
      }),
    )
    const page = browser.pages()[0]
    await page.goto('https://slides.example.test/')
    const worker = browser.serviceWorkers()[0] || (await browser.waitForEvent('serviceworker'))
    const ticket = await bridge.listen()
    await worker.evaluate(async (key) => {
      const api = globalThis as any
      const [tab] = await api.chrome.tabs.query({ active: true, currentWindow: true })
      await api.pair(key, tab.id)
    }, ticket)
    const [item] = bridge.list()
    expect(item.name).toBe('Diapositivas')
    expect(item.image.startsWith('data:image/jpeg')).toBe(true)
    for (const n of [1, 2]) {
      expect(await bridge.click(item.id), 'avance ' + n).toBe(true)
      await expect(page).toHaveURL('https://slides.example.test/#' + n)
    }
    const other = await browser.newPage()
    await other.goto('https://slides.example.test/otra')
    await other.bringToFront()
    expect(await bridge.click(item.id)).toBe(false)
    await page.goto('https://slides.example.test/diferente')
    await expect.poll(() => bridge.list().length).toBe(0)
  } finally {
    bridge.close()
    await browser.close()
  }
})
