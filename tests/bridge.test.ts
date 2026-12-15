import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const WebSocket = require('ws')
const { createBridge } = require('../desktop/tabs.cjs')
test('solo se agrega la pestaña enlazada y el clic requiere confirmación', async () => {
  const bridge = createBridge()
  try {
    const ticket = await bridge.listen()
    const [port, token] = ticket.split('-')
    function dial(key: string) {
      return new WebSocket('ws://127.0.0.1:' + port + '/' + key, {
        origin: 'chrome-extension://' + 'a'.repeat(32),
      })
    }
    await assert.rejects(once(dial('wrong'), 'open'))
    const tab = dial(token)
    await once(tab, 'open')
    tab.send(
      JSON.stringify({ title: 'Presentación en Chrome', image: 'data:image/jpeg;base64,/9j/2Q==' }),
    )
    await new Promise((resolve) => setTimeout(resolve, 40))
    const selected = bridge.list()[0]
    assert.equal(selected.name, 'Presentación en Chrome')
    assert.equal(await bridge.click('another'), false)
    const received = once(tab, 'message')
    const clicked = bridge.click(selected.id)
    const msg = JSON.parse(String((await received)[0]))
    assert.equal(msg.type, 'click')
    tab.send(JSON.stringify({ id: msg.id, ok: true }))
    assert.equal(await clicked, true)
    tab.close()
    await once(tab, 'close')
    assert.equal(await bridge.click(selected.id), false)
  } finally {
    bridge.close()
  }
})
