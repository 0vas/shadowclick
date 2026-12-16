import { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { LockKeyhole } from 'lucide-react'
import { GuestControl, JoinForm } from './guest'
import { Session, initial, cleanName, type Status } from './session'
import './style.css'

type Send = (data?: string) => void
declare global {
  interface Window {
    shadowReady: Promise<void>
    shadowConnect: (
      host: string,
      key: string,
      pin: string,
      cb: (data: string) => void,
    ) => Send | null
  }
}
function controller(host: string, key: string, pin: string, closed: () => void) {
  let post: Send | null = null,
    stopped = false
  let receive: ((p: Packet) => void) | undefined
  return {
    onPacket(cb: (p: Packet) => void) {
      receive = cb
      return () => {
        receive = undefined
      }
    },
    async dial() {
      await window.shadowReady
      if (stopped) return
      post = window.shadowConnect(host, key, pin, (data) => {
        if (stopped) return
        if (!data) {
          post = null
          closed()
          return
        }
        receive?.(JSON.parse(data))
      })
      if (!post) throw Error()
    },
    async sendPacket(id: string, value: string | null) {
      post?.(JSON.stringify({ ID: id, Type: value === null ? 'close' : 'data', Data: value || '' }))
    },
    async stop() {
      stopped = true
      post?.()
      post = null
    },
  }
}

function Remote() {
  const [name, setName] = useState('')
  const [code, codeSet] = useState('')
  const [error, fail] = useState('')
  const [status, update] = useState<Status>()
  const ref = useRef<Session | null>(null)
  const full = status?.phase === 'active' || status?.phase === 'paused'
  useEffect(() => {
    const close = () => ref.current?.end()
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !(e.target as HTMLElement).closest('input,button')) {
        e.preventDefault()
        ref.current?.click()
      }
    }
    window.addEventListener('pagehide', close)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pagehide', close)
      window.removeEventListener('keydown', key)
    }
  }, [])
  function join() {
    const parts =
      /^https:\/\/0vas\.github\.io\/shadowclick\/join\/#([a-z0-9][a-z0-9-]{0,62}\.(?:trycloudflare\.com|app\.lhr\.life))\/([\w-]{22})\.([0-9a-f]{64})$/.exec(
        code.trim(),
      )
    if (!parts) return fail('Pega el enlace completo de una sala de Internet.')
    if (!cleanName(name)) return fail('Escribe tu nombre.')
    const [, host, key, pin] = parts
    const bridge = controller(host, key, pin, () =>
      room.end('No se pudo verificar la sala o se perdió la conexión.'),
    )
    const room: Session = new Session(
      'guest',
      key,
      update,
      cleanName(name),
      { online: true, host, key, endpoint: host },
      bridge,
    )
    ref.current = room
    codeSet('')
    update(initial)
    room
      .open()
      .catch(() =>
        room.end('No se pudo abrir el mando. Usa una versión reciente de Brave o Chrome.'),
      )
  }
  function leave() {
    ref.current?.end()
    ref.current = null
    update(undefined)
  }
  return (
    <div className="shell portable">
      <header>
        <strong>ShadowClick</strong>
        <LockKeyhole size={14} /> Mando de invitado
      </header>
      {!status ? (
        <main className="flow">
          <JoinForm {...{ name, setName, code, codeSet, fail, join }} portable />
          {error && <p role="alert">{error}</p>}
        </main>
      ) : (
        <main className={full ? 'remote' : 'state'}>
          {status.phase === 'opening' && <h1>Conectando…</h1>}
          {status.phase === 'ended' && <h1>Sesión finalizada</h1>}
          <GuestControl
            status={status}
            unlock={(value) => void ref.current?.unlock(value)}
            click={() => ref.current?.click()}
          />
          {status.message && <p role="status">{status.message}</p>}
          <button className="end" onClick={leave}>
            {status.phase === 'ended' ? 'Volver' : 'Salir de la sala'}
          </button>
        </main>
      )}
    </div>
  )
}
if (window.top === window && location.protocol === 'file:')
  createRoot(document.getElementById('root')!).render(<Remote />)
else document.body.textContent = 'Descarga el archivo y ábrelo en tu computadora.'
