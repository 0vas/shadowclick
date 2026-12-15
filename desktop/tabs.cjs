const { WebSocketServer } = require('ws')
const { randomUUID, randomBytes } = require('node:crypto')
const { once } = require('node:events')
function createBridge() {
  let server, ticket, heartbeat, starting
  const tabs = new Map()
  async function start() {
    const token = randomBytes(16).toString('hex')
    const wss = (server = new WebSocketServer({
      host: '127.0.0.1',
      port: 0,
      path: '/' + token,
      maxPayload: 2 * 1024 * 1024,
      verifyClient: ({ origin }) => /^chrome-extension:\/\/[a-p]{32}$/.test(origin),
    }))
    wss.on('connection', (ws) => {
      const id = 'tab:' + randomUUID()
      const state = { ws }
      ws.on('error', () => ws.terminate())
      ws.on('close', () => {
        tabs.delete(id)
        state.pending?.resolve(false)
      })
      ws.on('message', (data) => {
        try {
          const msg = JSON.parse(String(data))
          if (state.source) {
            if (msg.id === state.pending?.id) state.pending?.resolve(msg.ok === true)
            return
          }
          if (
            typeof msg.title !== 'string' ||
            typeof msg.image !== 'string' ||
            !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(msg.image) ||
            tabs.size >= 16
          )
            return ws.terminate()
          state.source = { id, name: msg.title.slice(0, 100), image: msg.image }
          tabs.set(id, state)
          ws.send(JSON.stringify({ type: 'ready' }))
        } catch {
          ws.terminate()
        }
      })
    })
    await once(wss, 'listening')
    if (server !== wss) {
      wss.close()
      return ''
    }
    heartbeat = setInterval(() => {
      for (const ws of wss.clients) if (ws.readyState === 1) ws.send('{"type":"ping"}')
    }, 18000)
    ticket = wss.address().port + '-' + token
    return ticket
  }
  return {
    listen() {
      return (starting ??= start())
    },
    list: () => Array.from(tabs.values(), (t) => t.source),
    keep(id) {
      for (const [other, tab] of tabs) if (other !== id) tab.ws.terminate()
      server?.close()
    },
    click(id) {
      const tab = tabs.get(id)
      if (!tab || tab.pending || tab.ws.readyState !== 1) return false
      return new Promise((resolve) => {
        const key = randomUUID()
        const timer = setTimeout(() => tab.pending?.resolve(false), 800)
        tab.pending = {
          id: key,
          resolve: (ok) => {
            clearTimeout(timer)
            tab.pending = null
            resolve(ok)
          },
        }
        tab.ws.send(JSON.stringify({ type: 'click', id: key, expires: Date.now() + 500 }))
      })
    },
    close() {
      clearInterval(heartbeat)
      if (server) for (const ws of server.clients) ws.terminate()
      server?.close()
      tabs.clear()
      server = ticket = starting = undefined
    },
  }
}
module.exports = { createBridge }
