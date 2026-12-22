// Diagnose the outside of our own temporary tunnel only after a failed join.
// Never send a password, follow a redirect, or log the URL, body or exception.
const { createHash, randomBytes } = require('node:crypto')
const { request } = require('node:https')
function diagnose({ host, key }, send = request) {
  return new Promise((resolve) => {
    const req = send({
      hostname: host,
      path:
        '/room/' +
        createHash('sha256')
          .update('path/' + key)
          .digest('hex'),
      signal: AbortSignal.timeout(8000),
      headers: {
        'Sec-WebSocket-Key': randomBytes(16).toString('base64'),
        'Sec-WebSocket-Version': '13',
        Connection: 'Upgrade',
        Upgrade: 'websocket',
      },
    })
    req.on('upgrade', (_, socket) => {
      socket.destroy()
      resolve('WSS available')
    })
    req.on('response', (res) => {
      res.destroy()
      resolve('HTTP ' + Number(res.statusCode))
    })
    req.on('error', (e) =>
      resolve(
        [
          'ENOTFOUND',
          'ECONNRESET',
          'ECONNREFUSED',
          'ETIMEDOUT',
          'ABORT_ERR',
          'EAI_AGAIN',
          'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
        ].includes(e.code)
          ? e.code
          : 'Connection error',
      ),
    )
    req.end()
  })
}

function sameRoom(before, after) {
  const { parseConnection } = require('../../desktop/connection.cjs')
  const a = parseConnection(before)
  const b = parseConnection(after)
  if (!a || !b || a.key !== b.key || a.pin !== b.pin) return false
  return before === after ||
    (a.host.endsWith('.app.lhr.life') && b.host.endsWith('.app.lhr.life'))
}
module.exports = { diagnose, sameRoom }
