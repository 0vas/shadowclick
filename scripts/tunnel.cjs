// Pin upstream artifacts at build time. The packaged app never downloads executables.
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const os = process.env.GOOS || { win32: 'windows', darwin: 'darwin', linux: 'linux' }[process.platform]
const arch = process.env.GOARCH || { x64: 'amd64', arm64: 'arm64' }[process.arch]
const asset = os + '-' + arch + (os === 'windows' ? '.exe' : os === 'darwin' ? '.tgz' : '')
const hashes = {
  'darwin-amd64.tgz': '09d1bf18ac1659e14d008e4111be2e312b0227173ace39f96219c8e1fa3bf5a7',
  'darwin-arm64.tgz': '898c3fbb9660b56c1badc03e9cb978e9c503c206dc9ce611126da681de726d60',
  'linux-amd64': '55a73f40dfac9bee4a3bde83d8e8ff9364ba35816c4921adca949dc4fb9ba3ef',
  'linux-arm64': '113022beb797eb4bb1fa4a32f451aac7ea013dbfad1a55ee22b59c424bf2d373',
  'windows-amd64.exe': 'd0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba',
}
if (!hashes[asset]) throw Error('Unsupported tunnel platform')
const dir = process.argv[2] || 'build'
fs.mkdirSync(dir, { recursive: true })
const file = dir + '/cloudflared-' + asset
const target = dir + '/cloudflared' + (os === 'windows' ? '.exe' : '')
function verified() {
  return (
    fs.existsSync(file) &&
    createHash('sha256').update(fs.readFileSync(file)).digest('hex') === hashes[asset]
  )
}
if (!verified())
  execFileSync('curl', [
    '--fail',
    '--silent',
    '--show-error',
    '--location',
    '--retry',
    '2',
    '-o',
    file,
    'https://github.com/cloudflare/cloudflared/releases/download/2026.12.0/cloudflared-' + asset,
  ])
if (!verified()) throw Error('Invalid cloudflared checksum')
if (os === 'darwin') execFileSync('tar', ['-xzf', file, '-C', dir, 'cloudflared'])
else fs.copyFileSync(file, target)
fs.chmodSync(target, 0o755)
