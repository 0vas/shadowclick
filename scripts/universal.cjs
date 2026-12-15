const fs = require('node:fs')
const path = require('node:path')
const { tmpdir } = require('node:os')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { build, Platform, Arch } = require('electron-builder')
const lock = require('../package-lock.json')
const { version } = require('../package.json')
const run = (bin, args, opts = {}) => execFileSync(bin, args, { stdio: 'inherit', ...opts })
async function main() {
  if (process.platform !== 'darwin') throw Error('macOS required')
  const scratch = fs.mkdtempSync(path.join(tmpdir(), 'shadow-universal-'))
  try {
    const out = path.join(scratch, 'universal')
    fs.mkdirSync(out)
    const inputs = ['arm64', 'x64'].map((arch) => {
      const dir = path.join(scratch, arch)
      fs.mkdirSync(dir)
      const env = { ...process.env, GOARCH: arch === 'x64' ? 'amd64' : 'arm64', GOOS: 'darwin' }
      run(process.execPath, ['scripts/relay.cjs', dir], { env })
      run(process.execPath, ['scripts/spaces.cjs', arch, dir], { env })
      run(process.execPath, ['scripts/tunnel.cjs', dir], { env })
      const dep = lock.packages['node_modules/@koromix/koffi-darwin-' + arch]
      const tgz = path.join(dir, 'koffi.tgz')
      run('curl', ['-fsSL', '--retry', '3', '-o', tgz, dep.resolved])
      if (
        'sha512-' + createHash('sha512').update(fs.readFileSync(tgz)).digest('base64') !==
        dep.integrity
      )
        throw Error('Koffi checksum mismatch')
      run('tar', [
        '-xzf',
        tgz,
        '-C',
        dir,
        '--strip-components=2',
        'package/darwin_' + arch + '/koffi.node',
      ])
      return dir
    })
    for (const bin of ['shadow-relay', 'shadow-spaces', 'cloudflared', 'koffi.node']) {
      const dest = path.join(out, bin)
      run('lipo', ['-create', ...inputs.map((d) => path.join(d, bin)), '-output', dest])
      for (const arch of ['arm64', 'x86_64']) run('lipo', [dest, '-verify_arch', arch])
    }
    const extraResources = ['shadow-relay', 'shadow-spaces', 'cloudflared'].map((name) => ({
      from: path.join(out, name),
      to: name,
    }))
    for (const arch of ['arm64', 'x64'])
      extraResources.push({
        from: path.join(out, 'koffi.node'),
        to: 'koffi/darwin_' + arch + '/koffi.node',
      })
    extraResources.push({ from: 'extension', to: 'extension' })
    const config = path.join(scratch, 'universal.json')
    const base = require('../package.json').build
    fs.writeFileSync(
      config,
      JSON.stringify({
        ...base,
        directories: { output: scratch, buildResources: 'build' },
        npmRebuild: false,
        files: [...base.files, '!node_modules/@koromix/**/*'],
        mac: { ...base.mac, extraResources, x64ArchFiles: '**/koffi.node' },
      }),
    )
    await build({
      targets: Platform.MAC.createTarget(['dir'], Arch.universal),
      publish: 'never',
      config,
    })
    const app = path.join(scratch, 'mac-universal', 'ShadowClick.app')
    run('codesign', ['--verify', '--deep', '--strict', app])
    fs.mkdirSync('release', { recursive: true })
    const dest = path.resolve('release', 'ShadowClick-' + version + '-universal.zip')
    run('ditto', ['-c', '-k', '--keepParent', app, dest])
    console.log(dest)
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
