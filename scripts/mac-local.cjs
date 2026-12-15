// A local identity is optional on development Macs. Never use it for distribution.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

function signLocal(appPath) {
  const dir = path.join(os.homedir(), 'Library/Application Support/ShadowClick Signing')
  if (!fs.existsSync(dir)) return
  const keychain = path.join(dir, 'local.keychain-db')
  const id = fs.readFileSync(path.join(dir, 'fingerprint'), 'utf8').trim()
  if (!/^[0-9a-f]{40}$/i.test(id)) throw Error('Identidad local inválida')
  const password = execFileSync(
    '/usr/bin/security',
    [
      'find-generic-password',
      '-s',
      'app.shadowclick.local-signing',
      '-a',
      os.userInfo().username,
      '-w',
      path.join(os.homedir(), 'Library/Keychains/login.keychain-db'),
    ],
    { encoding: 'utf8' },
  ).trim()
  try {
    // Never propagate the unlock arguments through the build log.
    execFileSync('/usr/bin/security', ['unlock-keychain', '-p', password, keychain], {
      stdio: 'ignore',
    })
  } catch {
    throw Error('No se pudo abrir el llavero de firma de ShadowClick')
  }
  try {
    execFileSync(
      '/usr/bin/codesign',
      [
        '--force',
        '--sign',
        id,
        '--keychain',
        keychain,
        '--timestamp=none',
        '--preserve-metadata=identifier,entitlements,flags,runtime',
        appPath,
      ],
      { stdio: 'inherit' },
    )
    execFileSync('/usr/bin/codesign', [
      '--verify',
      '--deep',
      '--strict',
      '-R',
      '=identifier "app.shadowclick.desktop" and certificate leaf = H"' + id + '"',
      appPath,
    ])
  } finally {
    execFileSync('/usr/bin/security', ['lock-keychain', keychain])
  }
}
module.exports = { signLocal }
