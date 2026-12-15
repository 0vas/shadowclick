import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createInvite, normalizeInvite, roomId, sign, verify } from '../src/auth'
import { Gate, tabUrl } from '../desktop/policy.cjs'

test('la sala no publica la credencial y solo acepta códigos completos', async () => {
  const invite = createInvite()
  assert.equal(normalizeInvite(' ' + invite + '\n'), invite)
  assert.equal(normalizeInvite('123456'), null)
  assert.equal(normalizeInvite(invite + 'X'), null)
  assert.notEqual(invite, createInvite())
  assert.doesNotMatch(await roomId(invite), new RegExp(invite))
})

test('la prueba requiere la clave, el rol y los dos certificados del canal', async () => {
  const code = createInvite()
  const proof = await sign(code, 'host', 'a', 'b')
  assert.ok(await verify(proof, code, 'host', 'a', 'b'))
  assert.ok(!(await verify(proof, createInvite(), 'host', 'a', 'b')))
  assert.ok(!(await verify(proof, code, 'guest', 'a', 'b')))
  assert.ok(!(await verify(proof, code, 'host', 'a', 'c')))
  assert.ok(!(await verify('invalid', code, 'host', 'a', 'b')))
})

test('sin aprobación, durante la pausa y al finalizar no hay clics', () => {
  const gate = new Gate()
  assert.equal(gate.issue(), null)
  assert.ok(!gate.accept('click'))
  gate.enable()
  const ticket = gate.issue()
  gate.stop()
  assert.ok(!gate.accept(ticket))
  gate.enable()
  assert.ok(!gate.accept(ticket))
  assert.ok(gate.accept(gate.issue()))
})

test('caducidad, antirrepetición y límite de frecuencia', () => {
  let time = 0
  const gate = new Gate(() => time)
  gate.enable()
  const old = gate.issue()
  time = 3000
  assert.ok(!gate.accept(old))
  const ticket = gate.issue()
  assert.ok(!gate.accept({ ticket, x: 5 }))
  assert.ok(gate.accept(ticket))
  const next = gate.issue()
  assert.equal(next, null)
  assert.ok(!gate.accept(next))
  time += 400
  assert.ok(!gate.accept(ticket))
  assert.ok(!gate.accept(next))
  assert.ok(gate.accept(gate.issue()))
})

test('las pestañas solo admiten HTTPS sin credenciales', () => {
  for (const url of [
    'file:///etc/passwd',
    'javascript:alert(1)',
    'http://example.org',
    'https://user:pass@example.org',
    '',
  ]) {
    assert.equal(tabUrl(url), null)
  }
  assert.equal(tabUrl('https://example.org'), 'https://example.org/')
})

test('un clic invalida todos los permisos que aún estén en tránsito en la sala', () => {
  let now = 1000
  const gate = new Gate(() => now)
  gate.enable()
  const delayed = gate.issue()
  const newest = gate.issue()
  assert.ok(gate.accept(newest))
  now += 400
  assert.ok(!gate.accept(delayed))
  assert.ok(!gate.accept(newest))
  assert.ok(gate.accept(gate.issue()))
})

test('en Internet admite un viaje de 2,6 s, descarta clics antiguos y revoca al pausar', () => {
  let time = 0
  const gate = new Gate(() => time)
  gate.enable(true)
  const ticket = gate.issue()
  time += 2600
  assert.equal(gate.accept(ticket), true)
  assert.equal(gate.accept(ticket), false)
  time += 350
  const next = gate.issue()
  gate.stop()
  gate.enable(true)
  assert.equal(gate.accept(next), false)
  const late = gate.issue()
  time += 4500
  assert.equal(gate.accept(late), false)
})
