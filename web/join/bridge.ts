export function parseInvite(token: string) {
  const match =
    /^([a-z0-9][a-z0-9-]{0,62}\.(?:trycloudflare\.com|app\.lhr\.life)|(?:\d{1,3}\.){3}\d{1,3})\/([\w-]{22})\.([a-f0-9]{64})$/.exec(
      token,
    )
  if (!match) return
  const [, host, key, pin] = match
  const online = host.endsWith('.trycloudflare.com') || host.endsWith('.app.lhr.life')
  if (!online && host.split('.').some((n) => String(Number(n)) !== n || Number(n) > 255)) return
  return { host, key, pin, online, token }
}

type Invite = NonNullable<ReturnType<typeof parseInvite>>
async function loadGuest(signal: AbortSignal) {
  const compressed = typeof DecompressionStream !== 'undefined'
  const r = await fetch(compressed ? './guest.wasm.gz' : './guest.wasm', {
    signal,
    credentials: 'omit',
    redirect: 'error',
  })
  if (!r.ok || !r.body) throw Error('Transport unavailable')
  const bytes = await r.arrayBuffer()
  // Static hosts may apply Content-Encoding themselves.
  if (!compressed || new Uint8Array(bytes)[0] !== 0x1f) return bytes
  return new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
}

export const canJoin = Boolean(
  window.isSecureContext &&
    window.crypto?.subtle &&
    window.WebAssembly &&
    window.WebSocket &&
    window.MessageChannel,
)

export function browserBridge(invite: Invite, closed: () => void) {
  const ctrl = new AbortController()
  const frame = document.createElement('iframe')
  frame.sandbox.add('allow-scripts')
  frame.hidden = true
  frame.title = 'ShadowClick TLS'
  frame.referrerPolicy = 'no-referrer'
  let port: MessagePort | undefined
  let receive: ((p: Packet) => void) | undefined

  return {
    onPacket(cb: (p: Packet) => void) {
      receive = cb
      return () => {
        receive = undefined
      }
    },
    async dial() {
      const { host, key, pin, online } = invite
      if (!online || !canJoin) throw Error('Unsupported browser')
      const ready = new Promise<void>((resolve) => {
        window.addEventListener(
          'message',
          (event) => {
            if (
              port ||
              event.source !== frame.contentWindow ||
              event.origin !== 'null' ||
              event.data !== 'shadowclick:transport' ||
              event.ports.length !== 1
            )
              return
            port = event.ports[0]
            port.onmessage = ({ data }) => {
              if (ctrl.signal.aborted) return
              if (!data) return closed()
              receive?.(JSON.parse(data))
            }
            resolve()
          },
          { signal: ctrl.signal },
        )
      })
      frame.src = './transport.html'
      document.body.append(frame)
      const [wasm] = await Promise.all([loadGuest(ctrl.signal), ready])
      if (!ctrl.signal.aborted) port!.postMessage({ host, key, pin, wasm }, [wasm])
    },
    async sendPacket(id: string, value: string | null) {
      port?.postMessage(
        JSON.stringify({ ID: id, Type: value === null ? 'close' : 'data', Data: value || '' }),
      )
    },
    async stop() {
      ctrl.abort()
      port?.postMessage(null)
      port?.close()
      frame.remove()
    },
  }
}
