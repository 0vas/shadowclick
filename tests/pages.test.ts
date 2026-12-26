import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

before(() => {
  if (!process.env.PAGES_ALREADY_BUILT) execFileSync(process.execPath, ['scripts/pages.cjs'])
})

test('Pages exports a guide, browser remote, desktop invitation and entry redirect', () => {
  assert.deepEqual(readdirSync('web-dist').sort(), ['demo', 'docs', 'index.html', 'join', 'sitemap.xml'])
  assert.match(readFileSync('web-dist/demo/index.html', 'utf8'), /id="practice"/)
  const files = readdirSync('web-dist/join')
  assert.ok(files.includes('transport.html') && files.includes('guest.wasm'))
  assert.match(readFileSync('web-dist/join/index.html', 'utf8'), /no-referrer/)
  assert.match(readFileSync('web-dist/join/transport.html', 'utf8'), /wasm-unsafe-eval/)
  for (const lang of ['', 'es/']) {
    assert.ok(readFileSync('web-dist/docs/' + lang + 'index.html', 'utf8').includes('demo/?lang=' + (lang ? 'es' : 'en')))
    assert.match(readFileSync('web-dist/docs/' + lang + 'index.html', 'utf8'), /id="architecture"/)
  }
  const root = readFileSync('web-dist/index.html', 'utf8')
  assert.match(root, /href="\.\/docs\/"/)
  assert.doesNotMatch(root, /<form|<input|<script src|phone\.tsx|#join=/i)
})

test('search engines and link previews see only the two localized public guides', () => {
  const root = 'https://shadowclick.0vas.com/'
  const read = (file: string) => readFileSync('web-dist/' + file, 'utf8')
  const urls = [root + 'docs/', root + 'docs/es/']
  const sitemap = read('sitemap.xml')
  assert.deepEqual(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]), urls)
  for (const file of ['join/index.html', 'join/transport.html']) {
    assert.match(read(file), /name="robots" content="noindex,nofollow"/)
  }
  for (const [index, path] of ['docs/', 'docs/es/', ''].entries()) {
    const es = index === 1
    const url = urls[es ? 1 : 0]
    const html = read(path + 'index.html')
    assert.ok(html.length < 120000, 'keep inline offline assets out of public pages')
    assert.ok(html.includes('rel="canonical" href="' + url + '"'))
    assert.ok(html.includes('property="og:url" content="' + url + '"'))
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'))
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1]
    assert.ok(image?.startsWith(root + 'docs/assets/'))
    const png = readFileSync('web-dist/' + image!.slice(root.length))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
    if (!path) continue
    for (const [lang, href] of [['en', urls[0]], ['es', urls[1]], ['x-default', urls[0]]])
      assert.ok(html.includes('hreflang="' + lang + '" href="' + href + '"'))
    const app = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1] || '{}')
    assert.equal(app['@type'], 'SoftwareApplication')
    assert.equal(app.softwareVersion, JSON.parse(readFileSync('package.json','utf8')).publishedVersion)
    assert.equal(app.url, url)
    assert.ok(html.includes('name="description" content="' + app.description + '"'))
    assert.match(app.description, es ? /diapositivas/ : /slides/)
  }
})
