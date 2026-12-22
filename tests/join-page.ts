import { type Page } from '@playwright/test'
import { resolve, extname } from 'node:path'

export const joinURL = 'https://0vas.github.io/shadowclick/join/'
export async function joinPage(page: Page, token: string) {
  const types: Record<string, string> = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.wasm': 'application/wasm',
  }
  await page.route(joinURL + '**', (route) => {
    const file = route.request().url().split(/[?#]/)[0].slice(joinURL.length) || 'index.html'
    return route.fulfill({
      path: resolve('web-dist/join', file),
      contentType: types[extname(file)] || 'application/octet-stream',
    })
  })
  await page.goto(joinURL + '#' + token)
}
