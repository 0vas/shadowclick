const { isIPv4 } = require('node:net')
const { networkInterfaces } = require('node:os')
const { spawn } = require('node:child_process')
const { X509Certificate, createHash } = require('node:crypto')
const path = require('node:path')
function validAddress(host) {
  if (!isIPv4(host)) return false
  const [a, b] = host.split('.').map(Number)
  return a > 0 && a < 224 && !(a === 169 && b === 254)
}
const prefix = 'https://shadowclick.0vas.com/join/#'
const cloud = /^[a-z0-9][a-z0-9-]{0,62}\.(?:trycloudflare\.com|app\.lhr\.life)$/
function parseConnection(text) {
  if (typeof text !== 'string' || text.length > 260) return null
  const raw = text.trim()
  const start = [prefix, 'https://0vas.github.io/shadowclick/join/#', 'shadowclick://join/#'].find((p) => raw.startsWith(p))
  const match = start
    ? /^([a-z0-9.-]+)\/([\w-]{22})\.([0-9a-f]{64})$/.exec(raw.slice(start.length))
    : /^shadowclick:\/\/([\d.]+):7443\/#([\w-]{22})\.([0-9a-f]{64})$/.exec(raw)
  if (!match || (!validAddress(match[1]) && !cloud.test(match[1]))) return null
  return { host: match[1], key: match[2], pin: match[3] }
}
function makeConnection(host, key, pin) {
  const address = prefix + host + '/' + key + '.' + pin
  if (!parseConnection(address)) throw Error('Invitación inválida')
  return address
}
function addresses() {
  return Object.entries(networkInterfaces())
    .filter(([n]) => !/^(utun|tun|docker|veth|vmnet|vbox|br-|tailscale)/i.test(n))
    .flatMap(([, items]) =>
      items.filter((item) => !item.internal && validAddress(item.address)).map((item) => item.address),
    )
}
function pinCertificate(session, host, pin) {
  session.setCertificateVerifyProc(({ hostname, certificate }, cb) => {
    if (hostname !== host) return cb(-3)
    try {
      const hash = createHash('sha256').update(new X509Certificate(certificate.data).raw).digest('hex')
      cb(hash === pin ? 0 : -2)
    } catch {
      cb(-2)
    }
  })
}

function createNetwork(app, session, onFailure, onPacket, launch = spawn) {
  const file = path.join(
    app.isPackaged ? process.resourcesPath : path.join(__dirname, '../build'),
    'shadow-relay' + (process.platform === 'win32' ? '.exe' : ''),
  )
  let child,
    online = false
  let cancelAttempt
  function startOnline(config) {
    online = true
    const hosting = !config.Host
    let recovering = false
    let lastRecovery = -Infinity
    return new Promise((resolve, reject) => {
      function attempt(backup) {
        const proc = (child = launch(file, [], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }))
        let started = false
        let published
        const timer = setTimeout(fail, backup ? 14000 : 5000)
        cancelAttempt = () => {
          clearTimeout(timer)
          reject(Error('Sala cancelada'))
        }
        function fail() {
          if (child !== proc) return
          clearTimeout(timer)
          cancelAttempt = undefined
          child = undefined
          proc.stdin.end()
          if (started) {
            // One provider cycle per minute at most. Never restart a guest or
            // reconnect after an explicit stop (child identity checked above).
            if (!hosting || Date.now() - lastRecovery < 60000) return onFailure()
            lastRecovery = Date.now()
            recovering = true
            onPacket({ Type: 'reconnecting', ID: '', Data: '' })
            attempt(false)
            return
          }
          if (hosting && !backup) {
            onPacket({ Type: 'progress', ID: '', Data: 'localhost.run' })
            attempt(true)
          } else if (recovering) onFailure()
          else reject(Error('No se pudo verificar el acceso por Internet'))
        }
        proc.once('exit', fail)
        proc.once('error', fail)
        proc.stdin.on('error', fail)
        function accept(host, pin) {
          const connection = { host, key: config.Key, online: true }
          if (hosting) {
            if (!cloud.test(host) || host.endsWith('.app.lhr.life') !== backup)
              throw Error('Destino inválido')
            connection.invitation = makeConnection(host, config.Key, pin)
            published = { host, pin }
          }
          clearTimeout(timer)
          cancelAttempt = undefined
          started = true
          if (recovering) {
            recovering = false
            onPacket({ Type: 'invitation', ID: '', Data: connection.invitation })
          } else resolve(connection)
        }
        require('node:readline')
          .createInterface({ input: proc.stdout })
          .on('line', (line) => {
            if (child !== proc) return
            try {
              const msg = JSON.parse(line)
              if (!started && msg.Type === 'ready' && hosting) accept(msg.ID, msg.Data)
              else if (started && msg.Type === 'ready') {
                // Only the current relay can rotate its own verified backup address.
                if (
                  !backup ||
                  !published ||
                  published.pin !== msg.Data ||
                  published.host === msg.ID ||
                  typeof msg.ID !== 'string' ||
                  !cloud.test(msg.ID) ||
                  !msg.ID.endsWith('.app.lhr.life')
                ) return
                const link = makeConnection(msg.ID, config.Key, published.pin)
                published.host = msg.ID
                onPacket({ Type: 'invitation', ID: '', Data: link })
              } else if (started) onPacket(msg)
            } catch {
              fail()
            }
          })
        if (!hosting) accept(config.Host, config.Pin)
        proc.stdin.write(
          JSON.stringify(backup ? { ...config, Provider: 'localhost.run' } : config) + '\n',
        )
      }
      attempt(false)
    })
  }
  function send(id, data) {
    if (!online || !child || typeof id !== 'string' || !/^[a-f0-9]{48}$/.test(id)) return
    if (data !== null && (typeof data !== 'string' || data.length > 256)) return
    child.stdin.write(
      JSON.stringify({ ID: id, Type: data === null ? 'close' : 'data', Data: data || '' }) + '\n',
    )
  }

  function stop() {
    online = false
    cancelAttempt?.()
    cancelAttempt = undefined
    if (child) {
      child.stdin.end()
      child = undefined
    }
    session.setCertificateVerifyProc(null)
  }
  async function open(host, key) {
    if (host === 'internet') {
      stop()
      return startOnline({ Key: key })
    }
    if (!validAddress(host) || !/^[\w-]{22}$/.test(key)) throw Error('IPv4 inválida')
    stop()
    const proc = (child = spawn(file, [], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }))
    const room =
      'sc' +
      createHash('sha256')
        .update('shadowclick/2/room/' + key)
        .digest('hex')
    const info = await new Promise((resolve, reject) => {
      let ready = false,
        buffer = ''
      const fail = () => {
        if (child === proc) {
          child = undefined
          if (ready) onFailure()
        }
        reject(Error('No se pudo abrir el servidor local. Comprueba el puerto TCP 7443.'))
      }
      const timeout = setTimeout(() => proc.kill(), 7000)
      proc.once('exit', fail)
      proc.once('error', fail)
      proc.stdin.on('error', fail)
      proc.stdout.on('data', (data) => {
        buffer += data
        if (!buffer.includes('\n')) return
        clearTimeout(timeout)
        try {
          const info = JSON.parse(buffer)
          ready = true
          resolve(info)
        } catch {
          proc.kill()
        }
      })
      proc.stdin.write(JSON.stringify({ IP: host, Room: room }) + '\n')
    })
    if (child !== proc) throw Error('Sala cancelada')
    pinCertificate(session, '127.0.0.1', info.Pin)
    return {
      host: '127.0.0.1',
      key,
      invitation: makeConnection(host, key, info.Pin),
      turn: { urls: 'turn:' + info.Addr, username: info.User, credential: info.Password },
    }
  }
  function join(invitation) {
    const parsed = parseConnection(invitation)
    if (!parsed) return null
    stop()
    if (cloud.test(parsed.host))
      return { host: parsed.host, key: parsed.key, online: true, endpoint: invitation }
    pinCertificate(session, parsed.host, parsed.pin)
    return { host: parsed.host, key: parsed.key }
  }
  function dial(invitation) {
    const parsed = parseConnection(invitation)
    if (child || !parsed || !cloud.test(parsed.host)) throw Error('Invitación no válida')
    return startOnline({ Host: parsed.host, Key: parsed.key, Pin: parsed.pin })
  }
  return { open, join, stop, send, dial }
}
module.exports = { parseConnection, makeConnection, createNetwork, addresses }
