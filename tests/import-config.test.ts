import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { install } = createRequire(import.meta.url)('../scripts/import-mac-config.cjs')
const names = [
  'CSC_LINK',
  'CSC_KEY_PASSWORD',
  'APPLE_ID',
  'APPLE_APP_SPECIFIC_PASSWORD',
  'APPLE_TEAM_ID',
]
const sample = {
  repository: '0vas/shadowclick',
  key_id: '1234',
  secrets: Object.fromEntries(names.map((n) => [n, Buffer.alloc(64, 2).toString('base64')])),
}
function client(id = '1234', present: string[] = []) {
  const writes: string[] = []
  function api(route: string, body?: { key_id: string; encrypted_value: string }) {
    assert.ok(route.startsWith('repos/0vas/shadowclick/actions/secrets'))
    if (!body)
      return route.endsWith('public-key')
        ? { key_id: id }
        : { secrets: present.map((name) => ({ name })) }
    assert.deepEqual(body, { key_id: '1234', encrypted_value: sample.secrets.APPLE_ID })
    writes.push(route.split('/').pop()!)
  }
  return { writes, api }
}
test('configuracion sellada solo carga cinco valores para ShadowClick', () => {
  const target = client()
  install(sample, target.api)
  assert.deepEqual(target.writes.sort(), [...names].sort())
})
test('una clave rotada, un destino distinto o datos incompletos no producen cambios', () => {
  for (const invalid of [
    sample,
    { ...sample, repository: '0vas/hyperion' },
    { ...sample, secrets: {} },
  ]) {
    const target = client(invalid === sample ? '5678' : '1234')
    assert.throws(() => install(invalid, target.api))
    assert.equal(target.writes.length, 0)
  }
})
test('se preservan secretos que ya existen', () => {
  const target = client('1234', ['APPLE_ID'])
  install(sample, target.api)
  assert.equal(target.writes.length, 4)
  assert.ok(!target.writes.includes('APPLE_ID'))
})
test('la verificación de los cinco valores nunca escribe en GitHub', () => {
  const target = client()
  assert.equal(install(sample, target.api, false), 5)
  assert.equal(target.writes.length, 0)
})
