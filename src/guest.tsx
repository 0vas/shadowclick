import { useTranslation } from './i18n'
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
  const t = useTranslation()
  return (
    <>
      {' '}
      {mobile && <Wordmark />}
      <h1>
        {scanned ? t('Unirme a la sala') : t('Unirme a una sala')}
        <Crest />
      </h1>
      <p>
        {portable
          ? t('Pega la invitación de Internet que te envió el anfitrión.')
          : scanned
            ? t('Escribe tu nombre para que el anfitrión te admita.')
            : mobile
              ? t('Usa el código de quien presenta.')
              : code.includes('.app.lhr.life/')
                ? t('Sala por Internet · Túnel de localhost.run')
                : code.includes('.trycloudflare.com/')
                  ? t('Sala por Internet · Túnel de Cloudflare')
                  : code
                    ? t('Sala local · Usa la misma red del anfitrión.')
                    : t('Pega la invitación completa de quien presenta.')}
      </p>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault()
          join()
        }}
      >
        <label htmlFor="name">{t('Tu nombre')}</label>
        <input
          id="name"
          autoFocus={!mobile}
          autoComplete="off"
          maxLength={28}
          value={name}
          placeholder={t('Cómo te reconocerán')}
          onChange={(e) => {
            setName(e.target.value)
            fail('')
          }}
        />
        {!scanned && (
          <>
            <label htmlFor="invite">{portable ? t('Enlace de sala') : t('Código de sala')}</label>
            <input
              id="invite"
              autoComplete="off"
              spellCheck={false}
              placeholder={
                portable ? t('Pega la invitación completa') : t('Pega el código del anfitrión')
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
          {t('Unirme')} <ArrowRight />
        </button>
      </form>
    </>
  )
}
export function GuestControl({
  status,
  click,
  unlock,
  mobile,
}: {
  status: Status
  click: () => void
  unlock?: (value: string) => void
  mobile?: boolean
}) {
  const { phase, count, message } = status
  const paused = phase === 'paused'
  const full = phase === 'active' || paused
  const canClick = phase === 'active' && status.ready
  const t = useTranslation()
  return (
    <>
      {' '}
      {phase === 'password' && (
        <>
          <ShieldCheck className="stateIcon" />
          <h1>{t('Sala protegida')}</h1>
          <form
            className="fields"
            onSubmit={(e) => {
              e.preventDefault()
              const field = e.currentTarget.elements.namedItem('password') as HTMLInputElement
              unlock?.(field.value)
              field.value = ''
            }}
          >
            <label htmlFor="password">{t('Contraseña de la sala')}</label>
            <input
              autoFocus
              type="password"
              id="password"
              name="password"
              autoComplete="off"
              maxLength={128}
              required
              readOnly={status.busy}
            />
            <button className="primary wide" disabled={status.busy}>
              {t('Verificar contraseña')}
            </button>
          </form>
        </>
      )}
      {phase === 'checking' && (
        <>
          <ShieldCheck className="stateIcon" />
          <h1>{t('Verifica el acceso')}</h1>
          <p>{t('Compara este número por voz con quien presenta.')}</p>
          <div className="digits">{status.number}</div>
          <p className="hint">{t('Esperando a que te admitan…')}</p>
        </>
      )}
      {phase === 'waiting' && (
        <>
          <Radio className="stateIcon" />
          <h1>{t('Estás en la sala')}</h1>
          <p>{t('El mando se activará cuando empiece la presentación.')}</p>
        </>
      )}
      {full && (
        <>
          <div
            className="signal"
            title={message ? t(message) : undefined}
            role="status"
            aria-live="polite"
          >
            <i className={paused ? 'idle' : ''} />
            <b>{paused ? t('En pausa') : t('En vivo')}</b>
            <span>·</span>
            {count} {count === 1 ? t('clic') : t('clics')}
          </div>
          <Dial
            label={paused ? t('En pausa') : t('Enviar clic')}
            mode={paused ? 'paused' : 'send'}
            disabled={!canClick}
            action={click}
          />
          {!message && (
            <p className="shortcut">
              {paused ? (
                t('Control en pausa')
              ) : mobile ? (
                t('Toca el botón para avanzar')
              ) : (
                <>
                  <kbd>
                    <svg viewBox="0 0 20 10" aria-hidden="true">
                      <path
                        d="M2 2v5h16V2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {t('Espacio')}
                  </kbd>{' '}
                  {t('para avanzar')}
                </>
              )}
            </p>
          )}
        </>
      )}
    </>
  )
}
