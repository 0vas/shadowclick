// Isolated transport for the relay's opaque-origin guest channel. The parent
// authenticates this frame by WindowProxy before sharing anything on the port.
if (parent !== window && self.origin === 'null') {
  const { port1, port2 } = new MessageChannel()
  parent.postMessage('shadowclick:transport', new URL(location.href).origin, [port2])
  port1.onmessage = async ({ data }) => {
    port1.onmessage = null
    const emit = (packet) => port1.postMessage(packet)
    try {
      const go = new Go()
      const { instance } = await WebAssembly.instantiate(data.wasm, go.importObject)
      go.run(instance).catch(() => emit(''))
      const send = self.shadowConnect(data.host, data.key, data.pin, emit)
      if (!send) return emit('')
      port1.onmessage = ({ data }) => (data === null ? send() : send(data))
    } catch {
      emit('')
    }
  }
}
