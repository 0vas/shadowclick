// Compare the app's identity across two independently packaged builds on macOS.
const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const apps = process.argv.slice(2)
assert.ok(apps.length >= 1, 'Indica al menos una ruta a ShadowClick.app')
for (const file of apps) {
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', file])
  const requirement = execFileSync('/usr/bin/codesign', ['-d', '-r-', file], { encoding: 'utf8' })
    .split('designated => ')[1]
    ?.trim()
  assert.match(requirement || '', /identifier "app\.shadowclick\.desktop"/)
  assert.match(requirement, /certificate (leaf|0|root) = H"[0-9a-f]{40}"/i)
  assert.doesNotMatch(requirement, /cdhash/)
  for (const other of apps) {
    execFileSync('/usr/bin/codesign', ['--verify', '-R', '=' + requirement, other])
  }
}
console.log('Firma estable verificada en ' + apps.length + ' compilación(es)')
