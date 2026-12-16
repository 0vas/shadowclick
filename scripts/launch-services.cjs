// Open via Launch Services like Finder, without starting the binary directly.
const { execFileSync } = require('node:child_process')
const { readFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
const { chromium, expect } = require('@playwright/test')
async function verify(app, profile) {
  mkdirSync(profile, { mode: 0o700 })
  execFileSync('/usr/bin/open', [
    '-n',
    '-g',
    app,
    '--args',
    '--shadowclick-language=en',
    '--user-data-dir=' + profile,
    '--remote-debugging-port=0',
  ])
  function endpoint() {
    try {
      return readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')
    } catch {
      return []
    }
  }
  await expect.poll(() => endpoint().length, { timeout: 25000 }).toBeGreaterThanOrEqual(2)
  const [port, url] = endpoint()
  const client = await chromium.connectOverCDP('ws://127.0.0.1:' + port + url, { timeout: 10000 })
  const ctx = client.contexts()[0]
  const page = ctx.pages()[0] || (await ctx.waitForEvent('page', { timeout: 10000 }))
  try {
    await page.locator('.access').waitFor({ timeout: 13000 })
    await page.getByRole('button', { name: 'Continue', exact: true }).click({ timeout: 8000 })
    await expect(page.getByRole('button', { name: 'Create room', exact: true })).toBeVisible()
    console.log('Launch Services opened the installed copy')
  } finally {
    await page.evaluate(() => window.desktop.close()).catch(() => {})
    await client.close()
  }
}
verify(process.argv[2], process.argv[3]).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
