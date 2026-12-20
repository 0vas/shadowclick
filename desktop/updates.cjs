const fs = require('node:fs')
const path = require('node:path')
const { verify, createPublicKey, randomUUID } = require('node:crypto')

// Increment when the renderer needs a different preload, relay or native host.
const runtime = 3
const suffixes = {
  darwin: 'mac-update.zip',
  win32: 'windows-x64.exe',
  linux: 'linux-x86_64.AppImage',
}
const limit = 5 * 1024 * 1024
const asset = 'ShadowClick-ui.json'
const repo = 'https://github.com/0vas/shadowclick/releases'
const stable = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/

function newer(version, current) {
  if (!stable.test(version) || !stable.test(current)) throw Error('Invalid release')
  const parts = current.split('.').map(Number)
  for (const [i, n] of version.split('.').map(Number).entries())
    if (n !== parts[i]) return n > parts[i]
  return false
}

function decode(raw, pem) {
  if (raw.length > limit) throw Error('Update too large')
  const key = createPublicKey(pem)
  const { payload, signature } = JSON.parse(raw)
  if (
    key.asymmetricKeyType !== 'ed25519' ||
    typeof payload !== 'string' ||
    !verify(null, Buffer.from(payload), key, Buffer.from(signature, 'base64'))
  )
    throw Error('Invalid update signature')
  const data = JSON.parse(payload)
  if (
    data.product !== 'ShadowClick' ||
    !stable.test(data.version) ||
    !Number.isSafeInteger(data.runtime) ||
    !data.files?.['index.html'] ||
    !data.files['practice.html'] ||
    !data.files['tray.png']
  )
    throw Error('Invalid update')
  const names = Object.keys(data.files)
  if (names.length > 150) throw Error('Too many assets')
  for (const name of names) {
    if (
      !/^(?:index\.html|practice\.html|tray\.png|mark\.svg|assets\/[\w.-]+\.(?:js|css|woff2?|svg|png)|licenses\/[\w.-]+\.txt)$/.test(
        name,
      ) ||
      typeof data.files[name] !== 'string'
    )
      throw Error('Invalid asset')
  }
  return data
}

async function read(url, request) {
  const response = await request(url, { signal: AbortSignal.timeout(20000) })
  if (!response.ok || !response.body) throw Error('Update unavailable')
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > limit) throw Error('Update too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function createUpdater(dir, installed, pem, request = fetch, platform = process.platform) {
  const cache = path.join(dir, 'shadowclick-ui.json')
  let current = installed
  let pending
  let installer
  let checking
  function restore() {
    if (!pem || !fs.existsSync(cache)) return
    try {
      if (fs.statSync(cache).size > limit) return
      const data = decode(fs.readFileSync(cache), pem)
      if (data.runtime === runtime && newer(data.version, installed)) return data
    } catch {
      /* A corrupt cache never prevents a bundled launch. */
    }
  }
  async function check() {
    installer = undefined
    if (!pem) return { state: 'disabled' }
    const release = JSON.parse(
      await read('https://api.github.com/repos/0vas/shadowclick/releases/latest', request),
    )
    const version = release.tag_name?.replace(/^v/, '')
    if (release.tag_name !== 'v' + version || release.draft || release.prerelease)
      throw Error('Invalid release')
    if (!newer(version, current)) return { state: 'current' }
    if (!release.assets.some((a) => a.name === asset)) return { state: 'native', version }
    const raw = await read(repo + '/download/v' + version + '/' + asset, request)
    const data = decode(raw, pem)
    if (data.version !== version) throw Error('Release mismatch')
    // Full installers can upgrade across runtimes. Only a signed digest and a
    // locally constructed GitHub URL can reach the native installer.
    if (data.installers) {
      const suffix = suffixes[platform]
      if (!suffix) return { state: 'native', version }
      const { sha512, size } = data.installers[platform] ?? {}
      if (
        typeof sha512 !== 'string' ||
        !/^[A-Za-z0-9+/]{86}==$/.test(sha512) ||
        !Number.isSafeInteger(size) ||
        size < 1 ||
        size > 1024 * 1024 * 1024
      )
        throw Error('Invalid installer metadata')
      const url = repo + '/download/v' + version + '/ShadowClick-' + version + '-' + suffix
      installer = { version, files: [{ url, sha512, size }] }
      return { state: 'installer', version }
    }
    if (data.runtime !== runtime) return { state: 'native', version }
    pending = { raw, data }
    return { state: 'ready', version }
  }
  return {
    restore,
    get installer() {
      return installer
    },
    discard() {
      fs.rm(cache, { force: true }, () => {})
    },
    get version() {
      return current
    },
    check() {
      if (pending) return Promise.resolve({ state: 'ready', version: pending.data.version })
      return (checking ??= check().finally(() => {
        checking = undefined
      }))
    },
    take() {
      const next = pending
      pending = undefined
      return next
    },
    activate(data, raw) {
      if (raw) {
        const tmp = cache + '.' + randomUUID()
        try {
          fs.writeFileSync(tmp, raw, { flag: 'wx', mode: 0o600 })
          fs.renameSync(tmp, cache)
        } finally {
          fs.rmSync(tmp, { force: true })
        }
      }
      current = data?.version ?? installed
    },
  }
}
module.exports = { createUpdater, decode, newer, runtime, asset }
