import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const input = 'package.json'
const version = JSON.parse(readFileSync(input, 'utf8')).version
const sha = createHash('sha256').update(readFileSync(input)).digest('hex')
const dummy = {
  CSC_LINK: 'dummy-p12-value',
  CSC_KEY_PASSWORD: 'dummy-password',
  APPLE_TEAM_ID: 'AAAAAAAAAA',
  APPLE_ID: 'test@example.invalid',
  APPLE_APP_SPECIFIC_PASSWORD: 'dummy-secret',
}
function check(hash: string, env: Record<string, string>) {
  const r = spawnSync('bash', ['scripts/notarize-mac.sh', input, hash, version, 'release'], {
    env: { PATH: '/usr/bin:/bin', ...env },
    encoding: 'utf8',
  })
  assert.notEqual(r.status, 0)
  assert.doesNotMatch(r.stdout + r.stderr, /dummy-|test@example/)
  return r.stderr
}
test(
  'la firma rechaza archivos alterados antes de usar credenciales',
  { skip: process.platform === 'win32' },
  () => {
    assert.match(check('0'.repeat(64), dummy), /SHA-256/)
  },
)
test('la firma rechaza credenciales incompletas', { skip: process.platform === 'win32' }, () => {
  for (const field of Object.keys(dummy)) {
    assert.match(check(sha, { ...dummy, [field]: '' }), new RegExp(field))
  }
})
test(
  'el ZIP universal supera todos los controles locales antes de la firma',
  { skip: process.platform !== 'darwin' || !process.env.TEST_SIGNING_ZIP },
  () => {
    const file = process.env.TEST_SIGNING_ZIP!
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex')
    const result = spawnSync(
      'bash',
      ['scripts/notarize-mac.sh', file, hash, version, '--check-input'],
      {
        encoding: 'utf8',
        env: { PATH: '/usr/bin:/bin' },
      },
    )
    assert.equal(result.status, 0, result.stderr.slice(0, 300))
    assert.match(result.stdout, /Verified input/)
  },
)
