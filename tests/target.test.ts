import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bindTarget } from '../desktop/selection.cjs'
import { parseConnection, makeConnection } from '../desktop/connection.cjs'
test('la selección no consulta el puntero hasta recibir un clic y comprueba ventana y pantalla', () => {
  let id = 345,
    display = '1',
    sent = 0,
    checks = 0
  const adapter = {
    current: () => {
      checks++
      return id
    },
    matches: (a: number, b: number) => a === b,
    click: () => {
      sent++
      return true
    },
  }
  const pointer = () => ({ x: 12, y: 14 })
  const target = bindTarget(adapter, pointer, { scope: 'app', id: 'window:346:0' }, () => display)
  assert.equal(checks, 0)
  assert.equal(target.click(true), false)
  assert.equal(sent, 0)
  assert.equal(target.click(), false)
  id = 346
  assert.equal(target.click(), true)
  const monitor = bindTarget(
    adapter,
    pointer,
    { scope: 'desktop', id: 'screen:0:0', displayId: '2' },
    () => display,
  )
  assert.equal(monitor.click(), false)
  display = '2'
  assert.equal(monitor.click(), true)
  assert.equal(sent, 2)
  assert.throws(() =>
    bindTarget(adapter, pointer, { scope: 'app', id: 'screen:0:0' }, () => display),
  )
})
test('invitaciones completas con IPv4, huella y clave, sin URLs arbitrarias', () => {
  const key = 'a'.repeat(22),
    pin = 'b'.repeat(64)
  const invitation = makeConnection('192.168.10.32', key, pin)
  assert.deepEqual(parseConnection(invitation), { host: '192.168.10.32', key, pin })
  for (const wrong of [
    'https://example.org',
    key,
    invitation + '@site',
    invitation.slice(0, -2),
    invitation.replace('192.168.10.32', '0.0.0.0'),
  ])
    assert.equal(parseConnection(wrong), null)
})
test('enlace HTTPS con fragmento privado, protocolo de escritorio y lista cerrada de destinos', () => {
  const key = 'k'.repeat(22),
    pin = 'c'.repeat(64)
  for (const host of ['192.168.1.8', 'one-two-three-four.trycloudflare.com']) {
    const url = makeConnection(host, key, pin)
    assert.equal(url, 'https://shadowclick.0vas.com/join/#' + host + '/' + key + '.' + pin)
    const legacy = url.replace('shadowclick.0vas.com/', '0vas.github.io/shadowclick/')
    assert.deepEqual(parseConnection(legacy), { host, key, pin })
    assert.deepEqual(parseConnection(url), { host, key, pin })
    assert.deepEqual(
      parseConnection(
        url.replace('https://shadowclick.0vas.com/join/', 'shadowclick://join/'),
      ),
      { host, key, pin },
    )
    for (const bad of [
      url.replace('0vas', 'evil'),
      url.replace(host, host + '.example.org'),
      url.replace('#', '?'),
      url + '@evil.com',
    ])
      assert.equal(parseConnection(bad), null)
  }
})
test('La invitación alternativa solo acepta el dominio asignado por localhost.run', () => {
  const key = 'a'.repeat(22),
    pin = 'c'.repeat(64)
  const host = 'example123.app.lhr.life'
  const url = makeConnection(host, key, pin)
  assert.deepEqual(parseConnection(url), { host, key, pin })
  for (const other of [
    'app.lhr.life',
    'foo.lhr.life',
    'abc.app.lhr.life.other.org',
    'evil.foo.app.lhr.life',
    'a.b.app.lhr.life',
  ])
    assert.equal(parseConnection(url.replace(host, other)), null)
})

test('macOS comprueba la ventana que recibiría el clic y el proceso activo en varias pantallas', () => {
  const { macWindowMatches } = require('../desktop/selection.cjs')
  const position = { x: 337, y: 434 }
  const hit = (point: { x: number; y: number }) => {
    assert.deepEqual(point, { x: 337, y: 548 })
    return 2775
  }
  // An overlapping rectangle alone (Dock or Notification Center) is not a hit.
  assert.equal(
    macWindowMatches(2775, 25, position, 982, hit, () => 25),
    true,
  )
  assert.equal(
    macWindowMatches(
      2775,
      25,
      position,
      982,
      () => 29,
      () => 25,
    ),
    false,
  )
  assert.equal(
    macWindowMatches(2775, 25, position, 982, hit, () => 99),
    false,
  )
  assert.equal(
    macWindowMatches(
      2775,
      25,
      position,
      982,
      () => 0,
      () => 25,
    ),
    false,
  )
  assert.equal(
    macWindowMatches(
      2775,
      25,
      { x: -50, y: -300 },
      982,
      ({ x, y }: { x: number; y: number }) => (x === -50 && y === 1282 ? 2775 : 0),
      () => 25,
    ),
    true,
  )
})
