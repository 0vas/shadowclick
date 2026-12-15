import { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { LockKeyhole, LoaderCircle } from 'lucide-react'
import { GuestControl, JoinForm } from './guest'
import { Crest } from './poster'
import { Session, initial, cleanName, type Status } from './session'
import { inviteFromHash, normalizeInvite } from './auth'
import './style.css'

const scanned = inviteFromHash(location.hash)
const invalid = !!location.hash && !scanned
if (location.hash) history.replaceState(null, '', location.pathname)

function Phone() {
  const [name, setName] = useState('')
  const [code, codeSet] = useState(scanned || '')
  const [error, fail] = useState(
    invalid ? 'Invitación no válida. Solicita otro QR o pega el código.' : '',
  )
  const [status, update] = useState<Status>()
  const session = useRef<Session | null>(null)
  const phase = status?.phase
  const full = phase === 'active' || phase === 'paused'
  useEffect(() => {
    function stop() {
      session.current?.end()
    }
    window.addEventListener('pagehide', stop)
    return () => window.removeEventListener('pagehide', stop)
  }, [])
  function join() {
    const invite = normalizeInvite(code)
    if (!invite) return fail('Pega el código completo de 22 caracteres.')
    if (!cleanName(name)) return fail('Escribe tu nombre para que el anfitrión te reconozca.')
    if (!window.RTCPeerConnection) return fail('Abre este enlace en un navegador compatible con WebRTC.')
    fail('')
    update(initial)
    const client = new Session('guest', invite, update, cleanName(name))
    session.current = client
    client.open().catch(() => client.end('No se pudo iniciar el canal seguro.'))
  }
  function leave() {
    session.current?.end()
    session.current = null
    update(undefined)
  }
  return (
    <div className={'shell mobile ' + (!status ? 'landing' : full ? 'guest' : 'waiting')}>
      <header>
        <div className="mobileBrand">
          <Crest />
          ShadowClick
        </div>
        <span>
          <LockKeyhole />
          Mando web
        </span>
      </header>
      {!status ? (
        <main className="flow">
          <JoinForm {...{ name, setName, code, codeSet, fail, join, scanned }} mobile />
          {error && <p role="alert">{error}</p>}
          <p className="privacyNote">
            <LockKeyhole />
            Tu pantalla y tu audio quedan privados.
          </p>
        </main>
      ) : (
        <main className={full ? 'remote' : 'state'}>
          {phase === 'opening' && (
            <>
              <LoaderCircle className="spin" />
              <h1>Conectando…</h1>
            </>
          )}
          <GuestControl status={status} click={() => session.current?.click()} mobile />
          {phase === 'ended' && (
            <>
              <Crest />
              <h1>Sesión finalizada</h1>
              <p>
                {status.count} {status.count === 1 ? 'clic confirmado' : 'clics confirmados'}
              </p>
            </>
          )}
          {status.message && <p role="status">{status.message}</p>}
          <button onClick={leave} className={phase === 'ended' ? 'primary wide' : 'end'}>
            {phase === 'ended'
              ? 'Volver a entrar'
              : phase === 'opening'
                ? 'Cancelar'
                : 'Salir de la sala'}
          </button>
        </main>
      )}
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
if (window.top !== window.self || !window.isSecureContext || !crypto.subtle)
  root.render(<p>Abre la invitación directamente en un navegador mediante HTTPS.</p>)
else root.render(<Phone />)
