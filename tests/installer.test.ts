import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EventEmitter } from 'node:events'
import { createRequire } from 'node:module'
import { generateKeyPairSync } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const req = createRequire(import.meta.url)
const { createUpdater, decode } = req('../desktop/updates.cjs')
const { bundle, installersFor } = req('../scripts/ui-release.cjs')
const { install } = req('../desktop/installer.cjs')
const { privateKey, publicKey } = generateKeyPairSync('ed25519')
const pem = publicKey.export({ type: 'spki', format: 'pem' })
const version = '2.0.0'
const targets = {
  darwin: 'mac-update.zip',
  win32: 'windows-x64.exe',
  linux: 'linux-x86_64.AppImage',
}

test('only signed metadata can select an installer, with a pinned origin and platform', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sc-install-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const dist = join(dir, 'dist')
  mkdirSync(dist)
  for (const file of ['index.html', 'practice.html', 'tray.png'])
    writeFileSync(join(dist, file), 'fixture')
  const files = { darwin: 'mac', win32: 'win', linux: 'linux' }
  for (const file of Object.values(files)) writeFileSync(join(dir, file), 'abc')
  const installers = await installersFor(dir, files)
  const raw = bundle(dist, version, privateKey, installers)
  const hash =
    '3a81oZNherrMQXNJriBBMRLm+k6JqX6iCp7u5ktV05ohkpkqJ0/BqDa6PCOj/uu9RU1EI2Q86A4qmslPpUyknw=='
  assert.throws(() => decode(raw.replace(hash, 'modified'), pem))
  for (const [platform, suffix] of Object.entries(targets)) {
    const update = createUpdater(
      dir,
      '1.0.0',
      pem,
      async (url: string) =>
        url === 'https://api.github.com/repos/0vas/shadowclick/releases/latest'
          ? Response.json({ tag_name: 'v' + version, assets: [{ name: 'ShadowClick-ui.json' }] })
          : new Response(raw),
      platform,
    )
    assert.equal(update.installer, undefined)
    assert.deepEqual(await update.check(), { state: 'installer', version })
    assert.equal(update.take(), undefined)
    assert.deepEqual(update.installer, {
      version,
      files: [
        {
          url:
            'https://github.com/0vas/shadowclick/releases/download/v2.0.0/ShadowClick-2.0.0-' +
            suffix,
          sha512: hash,
          size: 3,
        },
      ],
    })
  }
})

function fixture() {
  const calls: unknown[] = []
  const info = {
    version,
    files: [{ url: 'https://example.invalid/fixture', size: 3, sha512: 'fake' }],
  }
  const engine = Object.assign(new EventEmitter(), {
    setFeedURL({ updateProvider }: any) {
      const provider = new updateProvider({}, this, {})
      assert.equal(provider.resolveFiles(info)[0].url.href, info.files[0].url)
      calls.push('feed')
    },
    async checkForUpdates() {
      return { isUpdateAvailable: true, updateInfo: info }
    },
    async downloadUpdate() {
      calls.push('download')
      engine.emit('download-progress', { percent: 64.8 })
    },
    quitAndInstall(...args: unknown[]) {
      calls.push(args)
    },
  })
  return { calls, info, engine }
}
test('downloads before silent installation and explicitly requests relaunch', async () => {
  const { calls, engine, info } = fixture()
  await install(
    engine,
    info,
    () => true,
    (n: number) => calls.push(n),
  )
  assert.deepEqual(calls, ['feed', 'download', 64, 100, [true, true]])
  assert.equal((engine as any).autoInstallOnAppQuit, false)
  assert.equal(engine.listenerCount('download-progress'), 0)
})
test('a download failure or a newly active room never triggers quit or installation', async () => {
  for (const failure of ['download', 'busy', 'start', 'install']) {
    const { calls, engine, info } = fixture()
    let idle = failure !== 'start'
    engine.downloadUpdate = async () => {
      if (failure === 'download') throw Error('hash mismatch')
      if (failure === 'busy') idle = false
    }
    if (failure === 'install')
      engine.quitAndInstall = () => {
        engine.emit('error', Error('cannot install'))
      }
    await assert.rejects(
      install(
        engine,
        info,
        () => idle,
        (n: number) => calls.push(n),
      ),
    )
    assert.deepEqual(
      calls,
      failure === 'start' ? [] : failure === 'install' ? ['feed', 100] : ['feed'],
    )
    assert.equal(engine.listenerCount('download-progress'), 0)
  }
})
