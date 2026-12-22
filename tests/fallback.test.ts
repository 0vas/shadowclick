import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { createRequire } from 'node:module'
const { createNetwork } = createRequire(import.meta.url)('../desktop/connection.cjs')
function fixture() {
  const events: any[] = []
  const procs: any[] = []
  function launch() {
    const proc = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(),
      stdout: new PassThrough(),
      config: null as any,
    })
    proc.stdin.once('data', (chunk) => {
      proc.config = JSON.parse(chunk)
    })
    procs.push(proc)
    return proc
  }
  const network = createNetwork(
    { isPackaged: false },
    { setCertificateVerifyProc() {} },
    () => events.push('closed'),
    (msg: any) => events.push(msg),
    launch,
  )
  return { procs, network, events }
}
const key = 'k'.repeat(22)
const ready = (host: string) =>
  JSON.stringify({ Type: 'ready', ID: host, Data: 'a'.repeat(64) }) + '\n'
test('si Cloudflare se queda colgado cambia de túnel y descarta el enlace tardío', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { network, procs, events } = fixture()
  const pending = network.open('internet', key)
  try {
    assert.equal(procs.length, 1)
    t.mock.timers.tick(5000)
    assert.equal(procs.length, 2)
    assert.equal(procs[0].stdin.writableEnded, true)
    assert.equal(procs[1].config.Provider, 'localhost.run')
    procs[0].stdout.write(ready('stale.trycloudflare.com'))
    procs[0].emit('exit', 1)
    procs[1].stdout.write(ready('second.app.lhr.life'))
    assert.equal((await pending).host, 'second.app.lhr.life')
    assert.equal(events.includes('closed'), false)
    t.mock.timers.tick(40000)
    assert.equal(procs[1].stdin.writableEnded, false)
  } finally {
    network.stop()
  }
})
test('un fallo inmediato inicia el respaldo y cancelar no abre otro túnel', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { network, procs } = fixture()
  const pending = network.open('internet', key)
  procs[0].emit('exit', 1)
  assert.equal(procs.length, 2)
  network.stop()
  await assert.rejects(pending)
  t.mock.timers.tick(30000)
  assert.equal(procs.length, 2)
  assert.equal(procs[1].stdin.writableEnded, true)
})
test('dos proveedores caídos devuelven el selector en 19 segundos como máximo', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { network, procs } = fixture()
  const pending = network.open('internet', key)
  t.mock.timers.tick(5000)
  t.mock.timers.tick(14000)
  await assert.rejects(pending)
  assert.equal(procs.length, 2)
  assert.ok(procs.every((p) => p.stdin.writableEnded))
})

test('la rotación de localhost.run actualiza la invitación sin cerrar el anfitrión', async () => {
  const { network, procs, events } = fixture()
  const pending = network.open('internet', key)
  procs[0].emit('exit', 1)
  const proc = procs[1]
  try {
    proc.stdout.write(ready('first.app.lhr.life'))
    const room = await pending
    events.length = 0
    proc.stdout.write(ready('first.app.lhr.life'))
    proc.stdout.write(ready('invalid.example.org'))
    proc.stdout.write(ready('second.app.lhr.life').replace('a'.repeat(64), 'b'.repeat(64)))
    proc.stdout.write(ready('second.app.lhr.life'))
    assert.deepEqual(events, [
      {
        Type: 'invitation',
        ID: '',
        Data: room.invitation.replace('first.', 'second.'),
      },
    ])
    assert.equal(proc.stdin.writableEnded, false)
    assert.equal(procs.length, 2)
  } finally {
    network.stop()
  }
})

test('al perder el túnel activo, retira el enlace y solo anuncia el reemplazo verificado', async () => {
  const { network, procs, events } = fixture()
  const pending = network.open('internet', key)
  try {
    procs[0].stdout.write(ready('first.trycloudflare.com'))
    const room = await pending
    procs[0].emit('exit', 1)
    assert.equal(events[0]?.Type, 'reconnecting')
    assert.equal(procs[1].config.Key, key)
    procs[1].emit('exit', 1)
    procs[2].stdout.write(ready('next.app.lhr.life'))
    assert.equal(
      events.at(-1).Data,
      room.invitation.replace('first.trycloudflare.com', 'next.app.lhr.life'),
    )
    procs[2].emit('exit', 1)
    assert.equal(events.at(-1), 'closed')
    assert.equal(procs.length, 3)
  } finally {
    network.stop()
  }
})

test('cerrar durante la reconexión impide que reaparezca la sala', async () => {
  const { network, procs, events } = fixture()
  const pending = network.open('internet', key)
  procs[0].stdout.write(ready('first.trycloudflare.com'))
  await pending
  procs[0].emit('exit', 1)
  network.stop()
  assert.equal(procs.length, 2)
  procs[1].stdout.write(ready('next.trycloudflare.com'))
  procs[1].emit('exit', 1)
  assert.deepEqual(
    events.map((e) => e.Type),
    ['reconnecting'],
  )
})
