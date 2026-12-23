import Peer, { type DataConnection } from 'peerjs'
import { clientId, createInvite, passwordKey, roomId, sign, verify, type Role } from './auth'

type Phase =
  | 'opening'
  | 'lobby'
  | 'password'
  | 'checking'
  | 'waiting'
  | 'active'
  | 'paused'
  | 'ended'
export type Member = { id: string; name: string; number: string; approved: boolean; count: number }
export type Status = {
  canBack?: boolean
  lastSender?: string
  phase: Phase
  members: Member[]
  number?: string
  message?: string
  invitation?: string
  reconnecting?: boolean
  count: number
  ready: boolean
  locked: boolean
  busy: boolean
}
export const initial: Status = {
  phase: 'opening',
  members: [],
  count: 0,
  ready: false,
  locked: false,
  busy: false,
}
const blocked: Record<ClickBlock, [string, string]> = {
  turn: [
    'El clic llegó tarde o coincidió con otro. Pide otro clic.',
    'Espera a que se active el botón y vuelve a pulsar.',
  ],
  focus: [
    'Activa la presentación y deja el puntero sobre ella.',
    'El anfitrión debe activar la presentación.',
  ],
  window: [
    'Activa la ventana elegida y deja el puntero quieto sobre la diapositiva.',
    'El anfitrión debe revisar la ventana y el puntero.',
  ],
  display: [
    'Deja el puntero quieto sobre la presentación en la pantalla elegida.',
    'El anfitrión debe revisar la pantalla y el puntero.',
  ],
  access: [
    'Revisa Accesibilidad y Grabación de pantalla.',
    'El anfitrión debe revisar sus permisos.',
  ],
}
const disconnected = 'Se perdió la conexión con la sala.'
const fingerprint = (sdp?: string) =>
  sdp?.match(/^a=fingerprint:sha-256 ([0-9A-F:]{95})\r?$/im)?.[1]
export const cleanName = (text: string) =>
  text
    .replace(/[^\p{L}\p{M}\p{N} ._'-]/gu, '')
    .trim()
    .replace(/ +/g, ' ')
    .slice(0, 28)
export const capacity = 16

type Link = {
  conn: Pick<DataConnection, 'send' | 'open' | 'close'>
  id: string
  verified: boolean
  lastSeen: number
  deadline: number
  number: string
  member?: Member
  challenge?: string
  candidate?: string
  failures?: number
}

export class Session {
  private unsubscribe?: () => void
  private peer?: Peer
  private links = new Map<string, Link>()
  private host: boolean
  private closed = false
  private status = initial
  private clock?: ReturnType<typeof setInterval>
  private timeout?: ReturnType<typeof setTimeout>
  private cooldown?: ReturnType<typeof setTimeout>
  private reconnect?: ReturnType<typeof setTimeout>
  private token = ''
  private processing = false
  private failures: number[] = []

  constructor(
    private role: Role,
    private code: string,
    private update: (s: Status) => void,
    private name: string,
    private network: Connection,
    private bridge:
      | Pick<NonNullable<Window['desktop']>, 'dial' | 'onPacket' | 'sendPacket' | 'stop'>
      | undefined = window.desktop,
    private protection?: string,
  ) {
    this.host = role === 'host'
  }
  private patch(changes: Partial<Status>) {
    if (this.closed) return
    this.status = { ...this.status, ...changes }
    this.update(this.status)
  }
  private roster() {
    this.patch({
      members: Array.from(this.links.values()).flatMap((l) => (l.member ? [l.member] : [])),
    })
  }
  private limit(ms: number, reason: string) {
    clearTimeout(this.timeout)
    this.timeout = setTimeout(() => this.end(reason), ms)
  }
  private packet({ ID: id, Type: type, Data: data }: Packet) {
    if (this.closed) return
    const bridge = this.bridge!
    if (this.host && type === 'reconnecting') {
      // The old relay is gone. Its transport IDs and admissions are no longer valid.
      this.links.clear()
      clearTimeout(this.cooldown)
      this.patch({ phase: 'lobby', members: [], reconnecting: true, message: '', ready: false })
      return
    }
    if (this.host && type === 'invitation') {
      this.patch({ invitation: data, reconnecting: false })
      return
    }
    const current = this.links.get(id)
    if (type === 'open') {
      if (
        this.status.locked ||
        this.links.size >= (this.host ? capacity - 1 : 1) ||
        !/^\d{6}$/.test(data)
      ) {
        void bridge.sendPacket(id, null)
        return
      }
      // The sidecar only reports peers after the TLS pin and both HMAC proofs pass.
      const conn = {
        open: true,
        send: (msg: unknown) => {
          if (typeof msg === 'string') void bridge.sendPacket(id, msg)
        },
        close: () => {
          void bridge.sendPacket(id, null)
        },
      }
      const number = data.slice(0, 3) + ' ' + data.slice(3)
      const link = {
        id,
        conn,
        verified: true,
        number,
        lastSeen: Date.now(),
        deadline: Date.now() + 300000,
      }
      this.links.set(id, link)
      if (!this.host) {
        clearTimeout(this.timeout)
        this.patch({ phase: 'checking', number })
        this.send(link, 'name:' + this.name)
      }
    } else if (current) {
      if (type === 'close') this.drop(current, disconnected)
      if (type === 'data' && typeof data === 'string' && data.length <= 80 && data !== 'verified')
        void this.receive(current, data)
    }
  }
  async open() {
    if (this.network.online) {
      const bridge = this.bridge!
      this.unsubscribe = bridge.onPacket((msg) => this.packet(msg))
      this.clock = setInterval(() => this.tick(), 850)
      if (this.host) {
        this.patch({ phase: 'lobby' })
        this.limit(7200000, 'La sala alcanzó el límite de dos horas.')
      } else {
        this.limit(30000, 'No se pudo conectar al túnel. Revisa que la sala siga abierta.')
        await bridge.dial(this.network.endpoint!)
      }
      return
    }
    const id = await roomId(this.code)
    if (this.closed) return
    const server = {
      host: this.network.host,
      port: 7443,
      secure: true,
      key: id,
      config: {
        iceServers: this.network.turn ? [this.network.turn] : [],
        iceTransportPolicy: (this.network.turn ? 'relay' : 'all') as RTCIceTransportPolicy,
      },
    }
    const peer = (this.peer = new Peer(this.host ? id : clientId(), server))
    this.limit(20000, 'No se pudo conectar. Revisa tu red y el código.')
    peer.on('open', () => {
      if (this.closed) return
      if (this.host) {
        if (this.status.phase !== 'opening') return this.patch({ message: '' })
        this.patch({ phase: 'lobby' })
        this.limit(7200000, 'La sala alcanzó el límite de dos horas.')
      } else this.attach(peer.connect(id, { reliable: true, serialization: 'raw' }))
    })
    peer.on('connection', (conn) => {
      if (
        !this.host ||
        this.closed ||
        this.status.locked ||
        this.links.size >= capacity - 1 ||
        conn.serialization !== 'raw'
      ) {
        conn.close()
        return
      }
      this.attach(conn)
    })
    peer.on('call', (call) => call.close())
    peer.on('error', (err) => {
      if (this.host && this.status.phase !== 'opening') {
        if (peer.disconnected)
          this.patch({
            message: 'Se interrumpió la admisión. Las conexiones activas siguen disponibles.',
          })
      } else if (!this.host && this.status.phase === 'opening') {
        this.end(
          err.type === 'peer-unavailable'
            ? 'No encontramos la sala. Revisa el código.'
            : disconnected,
        )
      } else if (this.host) this.end(disconnected)
    })
    peer.on('disconnected', () => {
      if (!this.host || this.closed) return
      this.patch({ message: 'Reconectando la sala…' })
      clearTimeout(this.reconnect)
      this.reconnect = setTimeout(() => {
        if (!this.closed && !peer.destroyed && peer.disconnected) peer.reconnect()
      }, 2500)
    })
    this.clock = setInterval(() => this.tick(), 850)
  }
  private tick() {
    const now = Date.now()
    for (const link of this.links.values()) {
      if (now > link.deadline || (link.verified && now - link.lastSeen > 8000)) {
        this.drop(
          link,
          link.verified ? 'Se agotó el tiempo de espera.' : 'No se pudo verificar la conexión.',
        )
      } else if (link.verified) this.send(link, 'ping')
    }
    if (this.host && this.status.phase === 'active') void this.issue()
  }
  private attach(conn: DataConnection) {
    const link: Link = {
      id: clientId(),
      conn,
      number: '',
      verified: false,
      lastSeen: 0,
      deadline: Date.now() + 18000,
    }
    this.links.set(link.id, link)
    let local = '',
      remote = '',
      checking = false,
      confirmed = false
    conn.on('close', () => this.drop(link))
    conn.on('error', () => this.drop(link, disconnected))
    conn.on('iceStateChanged', (state) => {
      if (['failed', 'disconnected', 'closed'].includes(state)) this.drop(link, disconnected)
    })
    conn.on('open', async () => {
      local = fingerprint(conn.peerConnection.localDescription?.sdp) || ''
      remote = fingerprint(conn.peerConnection.remoteDescription?.sdp) || ''
      if (!local || !remote) return this.drop(link, disconnected)
      const digest = await roomId([local, remote].sort().join('/'))
      const digits = String(parseInt(digest.slice(2, 10), 16) % 1000000).padStart(6, '0')
      link.number = digits.slice(0, 3) + ' ' + digits.slice(3)
      this.send(link, await sign(this.code, this.role, local, remote))
    })
    conn.on('data', async (data) => {
      if (!this.links.has(link.id) || typeof data !== 'string' || data.length > 80) return
      if (link.verified) return this.receive(link, data)
      if (checking && data === 'verified') {
        confirmed = true
        return
      }
      if (checking || !local || !remote) return
      checking = true
      if (!(await verify(data, this.code, this.host ? 'guest' : 'host', remote, local)))
        return this.drop(link, 'El código de seguridad no coincide.')
      if (!this.links.has(link.id)) return
      link.verified = true
      link.lastSeen = Date.now()
      link.deadline = Date.now() + 300000
      if (!this.host) {
        clearTimeout(this.timeout)
        this.peer?.disconnect()
        this.patch({ phase: 'checking', number: link.number })
      }
      // Both proofs must arrive before the guest discloses a display name.
      this.send(link, 'verified')
      if (confirmed) void this.receive(link, 'verified')
    })
  }
  private send(link: Link, message: string) {
    if (this.links.has(link.id) && link.conn.open) link.conn.send(message)
  }
  private broadcast(message: string) {
    for (const link of this.links.values()) if (link.member?.approved) this.send(link, message)
  }
  private async issue() {
    if (this.closed || this.processing || this.status.phase !== 'active') return
    // All admitted participants share one short-lived turn. The desktop gate
    // invalidates every outstanding ticket on the first accepted click.
    const ticket = await window.desktop?.ticket()
    if (ticket && !this.processing && this.status.phase === 'active')
      this.broadcast('ticket:' + ticket)
  }
  // A proof is valid once, only on this link. Never store the password in Status or the URL.
  private challenge(link: Link) {
    link.challenge = createInvite()
    this.send(link, 'password:' + link.challenge)
  }
  async unlock(password: string) {
    const link = this.links.values().next().value
    if (this.host || this.status.phase !== 'password' || this.status.busy || !link?.challenge)
      return
    const nonce = link.challenge
    this.patch({ busy: true, message: '' })
    try {
      const key = await passwordKey(password, this.code)
      const proof = await sign(key, 'guest', nonce, this.code)
      if (link.challenge === nonce) this.send(link, 'proof:' + proof)
    } catch {
      this.end('No se pudo verificar la conexión.')
    }
  }
  private register(link: Link, name: string) {
    if (this.links.get(link.id) !== link || this.closed) return
    if (this.status.locked) return this.drop(link)
    link.member = { id: link.id, name, number: link.number, approved: false, count: 0 }
    this.roster()
  }
  private async receive(link: Link, message: string) {
    link.lastSeen = Date.now()
    if (message === 'ping') return
    if (message === 'end') return this.drop(link)
    if (this.host) {
      if (message.startsWith('name:') && !link.member && !link.candidate) {
        const name = cleanName(message.slice(5))
        if (!name || this.status.locked) return this.drop(link)
        if (!this.protection) return this.register(link, name)
        link.candidate = name
        this.challenge(link)
        return
      }
      if (
        message.startsWith('proof:') &&
        this.protection &&
        link.challenge &&
        link.candidate &&
        !link.member
      ) {
        const nonce = link.challenge
        link.challenge = undefined
        const now = Date.now()
        this.failures = this.failures.filter((time) => now - time < 60000)
        if (this.failures.length >= 30) return this.drop(link)
        const valid = await verify(
          message.slice(6),
          this.protection,
          'guest',
          nonce,
          this.code,
        ).catch(() => false)
        if (this.links.get(link.id) !== link || this.closed || this.status.locked) return
        if (!valid) {
          this.failures.push(now)
          link.failures = (link.failures || 0) + 1
          if (link.failures >= 3) return this.drop(link)
          return this.challenge(link)
        }
        this.send(link, 'password-ok')
        return this.register(link, link.candidate)
      }
      const back = message.startsWith('back:')
      if (
        !link.member?.approved ||
        this.status.phase !== 'active' ||
        (!back && !message.startsWith('click:'))
      )
        return
      if (this.processing) return this.send(link, 'busy')
      this.processing = true
      this.broadcast('hold')
      try {
        const result = await window.desktop!.click(message.slice(back ? 5 : 6), back)
        if (result === true) {
          if (back) {
            this.patch({ message: '' })
            this.send(link, 'back-ok')
            return
          }
          link.member = { ...link.member, count: link.member.count + 1 }
          this.patch({ count: this.status.count + 1, lastSender: link.member.name, message: '' })
          this.roster()
          this.send(link, 'ok')
        } else {
          // Keep the generic response for older guests. Never send window names or coordinates.
          this.send(link, 'miss')
          this.send(link, 'why:' + result)
          this.patch({ message: 'Clic bloqueado. ' + blocked[result][0] })
        }
      } catch {
        this.end('No pudimos enviar el clic al destino.')
      } finally {
        this.processing = false
        clearTimeout(this.cooldown)
        if (!this.closed) this.cooldown = setTimeout(() => void this.issue(), 320)
      }
      return
    }
    if (
      /^password:[\w-]{22}$/.test(message) &&
      ['checking', 'password'].includes(this.status.phase)
    ) {
      const retry = !!link.challenge
      link.challenge = message.slice(9)
      return this.patch({
        phase: 'password',
        busy: false,
        message: retry ? 'Contraseña incorrecta. Vuelve a intentarlo.' : '',
      })
    }
    if (message === 'password-ok' && this.status.phase === 'password') {
      link.challenge = undefined
      return this.patch({ phase: 'checking', busy: false, message: '' })
    }
    if (message === 'verified') this.send(link, 'name:' + this.name)
    if (message === 'approved') {
      link.deadline = Infinity
      this.patch({ phase: 'waiting' })
    }
    if (message === 'can-back' && link.deadline === Infinity) this.patch({ canBack: true })
    if (message === 'back-ok') this.patch({ message: '' })
    if (message === 'paused') {
      this.token = ''
      this.patch({ phase: 'paused', ready: false, message: '' })
    }
    if (message.startsWith('ticket:') && link.deadline === Infinity) {
      this.token = message.slice(7)
      if (!this.status.ready || this.status.phase !== 'active')
        this.patch({ phase: 'active', ready: true })
    }
    if (message === 'hold' || message === 'busy') {
      this.token = ''
      this.patch({ ready: false })
    }
    if (message === 'ok') this.patch({ count: this.status.count + 1, message: '' })
    if (message.startsWith('why:')) {
      const reason = message.slice(4) as ClickBlock
      if (Object.hasOwn(blocked, reason))
        this.patch({ message: 'Clic bloqueado. ' + blocked[reason][1] })
    }
    if (message === 'miss')
      this.patch({ message: 'Clic bloqueado. Revisa el destino o espera tu turno.' })
  }
  private drop(link: Link, reason = '') {
    if (!this.links.delete(link.id)) return
    link.conn.close()
    if (!this.host)
      return this.end(
        this.status.phase === 'password'
          ? 'Acceso cerrado. Comprueba la contraseña y vuelve a unirte.'
          : reason,
      )
    if (link.member) this.roster()
    if (this.status.phase === 'active' && !this.status.members.some((m) => m.approved)) this.pause()
  }
  admit(id: string) {
    const link = this.links.get(id)
    if (!this.host || !link?.member || link.member.approved) return
    link.member = { ...link.member, approved: true }
    link.deadline = Infinity
    this.send(link, 'approved')
    this.send(link, 'can-back')
    if (this.status.phase === 'paused') this.send(link, 'paused')
    this.roster()
    void this.issue()
  }
  remove(id: string) {
    const link = this.links.get(id)
    if (!this.host || !link) return
    this.send(link, 'end')
    this.drop(link)
  }
  lock() {
    if (!this.host) return
    this.patch({ locked: !this.status.locked })
    if (this.status.locked)
      for (const link of this.links.values()) if (!link.member) this.drop(link)
  }
  click(back = false) {
    if (back && !this.status.canBack) return
    if (this.host || !this.token || this.status.phase !== 'active') return
    const link = this.links.values().next().value
    if (!link) return
    this.send(link, (back ? 'back:' : 'click:') + this.token)
    this.token = ''
    this.patch({ ready: false, message: '' })
  }
  async start() {
    if (
      !this.host ||
      this.closed ||
      this.status.busy ||
      !this.status.members.some((m) => m.approved) ||
      !['lobby', 'paused'].includes(this.status.phase)
    )
      return
    this.patch({ busy: true })
    try {
      const error = await window.desktop?.start()
      if (this.closed || this.status.reconnecting) return
      if (error) return this.patch({ message: error })
      this.patch({ phase: 'active', message: '' })
      if (!this.status.members.some((m) => m.approved)) return this.pause()
      await this.issue()
    } catch {
      this.end('No se pudo activar el destino.')
    } finally {
      this.patch({ busy: false })
    }
  }
  pause() {
    if (this.host && this.status.phase === 'active') {
      void window.desktop?.pause()
      this.patch({ phase: 'paused', message: '' })
      this.broadcast('paused')
    }
  }
  end(message = '') {
    if (this.closed) return
    this.closed = true
    this.protection = undefined
    this.unsubscribe?.()
    clearTimeout(this.cooldown)
    clearInterval(this.clock)
    clearTimeout(this.reconnect)
    clearTimeout(this.timeout)
    for (const link of this.links.values()) this.send(link, 'end')
    void this.bridge?.stop()
    this.links.clear()
    this.peer?.destroy()
    this.update({ ...initial, phase: 'ended', message, count: this.status.count })
  }
}
