import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const req = createRequire(import.meta.url)
const { createUpdater, runtime, asset, newer, decode } = req('../desktop/updates.cjs')
const pair = generateKeyPairSync('ed25519')
const pem = pair.publicKey.export({ type: 'spki', format: 'pem' })
const files = { 'index.html': 'YQ==', 'practice.html': 'Yg==', 'tray.png': 'Yw==' }
function signed(overrides = {}) {
  const payload = JSON.stringify({
    product: 'ShadowClick',
    runtime,
    version: '1.10.0',
    files,
    ...overrides,
  })
  const signature = sign(null, Buffer.from(payload), pair.privateKey).toString('base64')
  return JSON.stringify({ payload, signature })
}
function fixture(t: import('node:test').TestContext, raw: string, version = '1.10.0') {
  const dir = mkdtempSync(join(tmpdir(), 'shadow-updates-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const urls: string[] = []
  const update = createUpdater(dir, '1.9.0', pem, async (url: string) => {
    urls.push(url)
    return url === 'https://api.github.com/repos/0vas/shadowclick/releases/latest'
      ? Response.json({ tag_name: 'v' + version, assets: [{ name: asset }] })
      : new Response(raw)
  })
  return { dir, update, urls }
}

test('stages once and persists only after the renderer acknowledges activation', async (t) => {
  const { update, urls, dir } = fixture(t, signed())
  const [result] = await Promise.all([update.check(), update.check()])
  assert.equal(urls.length, 2)
  assert.deepEqual(result, { state: 'ready', version: '1.10.0' })
  const { data, raw } = update.take()
  assert.equal(update.restore(), undefined)
  update.activate(data, raw)
  assert.equal(createUpdater(dir, '1.9.0', pem).restore().version, '1.10.0')
  assert.equal(createUpdater(dir, '1.11.0', pem).restore(), undefined)
  writeFileSync(join(dir, 'shadowclick-ui.json'), signed().replace('1.10.0', '1.12.0'))
  assert.equal(update.restore(), undefined)
})

test('rejects tampering, traversal, oversized bundles and mismatched release tags', async (t) => {
  for (const raw of [
    signed().replace('1.10.0', '1.10.1'),
    signed({ files: { ...files, '../preload.cjs': 'YQ==' } }),
    signed({ files: {} }),
    signed({ product: 'other' }),
    'x'.repeat(6 * 1024 * 1024),
  ])
    assert.throws(() => decode(raw, pem))
  const { update } = fixture(t, signed({ version: '1.11.0' }))
  await assert.rejects(update.check())
  assert.equal(update.take(), undefined)
})

test('does not install older releases or incompatible native runtimes', async (t) => {
  assert.equal(newer('1.10.0', '1.9.3'), true)
  assert.throws(() => newer('1.2.3-beta', '1.2.2'))
  const old = fixture(t, signed(), '1.8.0')
  assert.equal((await old.update.check()).state, 'current')
  assert.equal(old.urls.length, 1)
  const native = fixture(t, signed({ runtime: runtime + 1 }))
  assert.equal((await native.update.check()).state, 'native')
  assert.equal(native.update.take(), undefined)
})
