import { ShieldCheck, Radio, ArrowRight } from 'lucide-react'
import { Dial } from './dial'
import { Wordmark, Crest } from './poster'
import type { Status } from './session'

type FormProps = {
  name: string
  setName: (s: string) => void
  code: string
  codeSet: (s: string) => void
  fail: (s: string) => void
  join: () => void
  mobile?: boolean
  scanned?: string | null
  portable?: boolean
}
export function JoinForm({
  name,
  setName,
  code,
  codeSet,
  fail,
  join,
  mobile,
  scanned,
  portable,
}: FormProps) {
  return (
    <>
      {' '}
      {mobile && <Wordmark />}
      <h1>
        {scanned ? 'Unirme a la sala' : 'Unirme a una sala'}
        <Crest />
      </h1>
      <p>
        {portable
          ? 'Pega la invitación de Internet que te envió el anfitrión.'
          : scanned
            ? 'Escribe tu nombre para que el anfitrión te admita.'
            : mobile
              ? 'Usa el código de quien presenta.'
              : code.includes('.app.lhr.life/')
                ? 'Sala por Internet · Túnel de localhost.run'
                : code.includes('.trycloudflare.com/')
                  ? 'Sala por Internet · Túnel de Cloudflare'
                  : code
                    ? 'Sala local · Usa la misma red del anfitrión.'
                    : 'Pega la invitación completa de quien presenta.'}
      </p>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault()
          join()
        }}
      >
        <label htmlFor="name">Tu nombre</label>
        <input
          id="name"
          autoFocus={!mobile}
          autoComplete="off"
          maxLength={28}
          value={name}
          placeholder="Cómo te reconocerán"
          onChange={(e) => {
            setName(e.target.value)
            fail('')
          }}
        />
        {!scanned && (
          <>
            <label htmlFor="invite">{portable ? 'Enlace de sala' : 'Código de sala'}</label>
            <input
              id="invite"
              autoComplete="off"
              spellCheck={false}
              placeholder={
                portable ? 'Pega la invitación completa' : 'Pega el código del anfitrión'
              }
              value={code}
              onChange={(e) => {
                codeSet(e.target.value)
                fail('')
              }}
            />
          </>
        )}
        <button disabled={!code.trim() || !name.trim()} className="primary wide">
          Unirme
          <ArrowRight />
        </button>
      </form>
    </>
  )
}
export function GuestControl({
  status,
  click,
  mobile,
}: {
  status: Status
  click: () => void
  mobile?: boolean
}) {
  const { phase, count, message } = status
  const paused = phase === 'paused'
  const full = phase === 'active' || paused
  const canClick = phase === 'active' && status.ready
  return (
    <>
      {' '}
      {phase === 'checking' && (
        <>
          <ShieldCheck className="stateIcon" />
          <h1>Verifica el acceso</h1>
          <p>Compara este número por voz con quien presenta.</p>
          <div className="digits">{status.number}</div>
          <p className="hint">Esperando a que te admitan…</p>
        </>
      )}
      {phase === 'waiting' && (
        <>
          <Radio className="stateIcon" />
          <h1>Estás en la sala</h1>
          <p>El mando se activará cuando empiece la presentación.</p>
        </>
      )}
      {full && (
        <>
          <div className="signal" role="status" aria-live="polite">
            <i className={paused ? 'idle' : ''} />
            {paused ? 'En pausa' : 'En vivo'}
            <span>·</span>
            {count} {count === 1 ? 'clic' : 'clics'}
          </div>
          <Dial
            label={paused ? 'En pausa' : 'Enviar clic'}
            mode={paused ? 'paused' : 'send'}
            disabled={!canClick}
            action={click}
          />
          {!message && (
            <p className="shortcut">
              {paused ? (
                'Control en pausa'
              ) : mobile ? (
                'Toca el botón para avanzar'
              ) : (
                <>
                  O pulsa <kbd>Espacio</kbd>
                </>
              )}
            </p>
          )}
        </>
      )}
    </>
  )
}
