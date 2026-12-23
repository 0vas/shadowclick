import { roomProvider } from './invitation'
import { useTranslation } from './i18n'
import { useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { ShieldCheck, Radio, ArrowRight } from 'lucide-react'
import { Dial, type ClickEffect } from './dial'
import { Crest } from './poster'
import type { Status } from './session'

type FormProps = {
  name: string
  setName: (s: string) => void
  code: string
  codeSet: (s: string) => void
  fail: (s: string) => void
  join: () => void
}
export function JoinForm({ name, setName, code, codeSet, fail, join }: FormProps) {
  const t = useTranslation()
  const provider = roomProvider(code)
  return (
    <>
      <h1>
        {t('Unirme a una sala')}
        <Crest />
      </h1>
      <p>
        {provider === 'localhost.run'
          ? t('Sala por Internet · Túnel de localhost.run')
          : provider === 'Cloudflare'
            ? t('Sala por Internet · Túnel de Cloudflare')
            : provider === 'local'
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
          autoFocus
          autoComplete="off"
          maxLength={28}
          value={name}
          placeholder={t('Cómo te reconocerán')}
          onChange={(e) => {
            setName(e.target.value)
            fail('')
          }}
        />
        <label htmlFor="invite">{t('Código de sala')}</label>
        <input
          id="invite"
          autoComplete="off"
          spellCheck={false}
          placeholder={t('Pega el código del anfitrión')}
          value={code}
          onChange={(e) => {
            codeSet(e.target.value)
            fail('')
          }}
        />
        <button disabled={!code.trim() || !name.trim()} className="primary wide">
          {t('Unirme')} <ArrowRight />
        </button>
      </form>
    </>
  )
}
function SlideBack({ disabled, send }: { disabled: boolean; send: () => void }) {
  const t = useTranslation()
  const start = useRef<{ x: number; y: number; id: number; travel: number } | null>(null)
  const [distance, move] = useState(0)
  function reset() {
    start.current = null
    move(0)
  }
  return (
    <div className="slideBack" aria-disabled={disabled}>
      <span style={{ opacity: 1 - distance / 110 }}>{t('Desliza atrás')}</span>
      <button
        type="button"
        className="backThumb"
        disabled={disabled}
        aria-label={t('Desliza atrás')}
        aria-keyshortcuts="ArrowLeft"
        style={{ transform: 'translateX(-' + distance + 'px)' }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          const el = e.currentTarget
          el.setPointerCapture(e.pointerId)
          start.current = {
            x: e.clientX,
            y: e.clientY,
            id: e.pointerId,
            travel: el.parentElement!.clientWidth - el.offsetWidth - 8,
          }
        }}
        onPointerMove={(e) => {
          const p = start.current
          if (!p || p.id !== e.pointerId) return
          if (Math.abs(e.clientY - p.y) > 30) return reset()
          move(Math.max(0, Math.min(p.travel, p.x - e.clientX)))
        }}
        onPointerUp={(e) => {
          const p = start.current
          reset()
          if (
            !disabled &&
            p &&
            p.id === e.pointerId &&
            Math.abs(e.clientY - p.y) <= 30 &&
            p.x - e.clientX >= Math.min(64, p.travel * 0.53)
          )
            send()
        }}
        onKeyDown={(e) => {
          if (e.repeat || e.code === 'Space') e.preventDefault()
        }}
        onLostPointerCapture={reset}
        onPointerCancel={reset}
        onBlur={reset}
        onClick={(e) => {
          if (e.detail === 0) send()
        }}
      >
        <ArrowLeft aria-hidden="true" />
      </button>
    </div>
  )
}
export function GuestControl({
  status,
  click,
  effect,
  unlock,
}: {
  status: Status
  click: (back?: boolean) => void
  effect: ClickEffect
  unlock?: (value: string) => void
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
            effect={effect}
          />
          {status.canBack && (
            <SlideBack key={String(canClick)} disabled={!canClick} send={() => click(true)} />
          )}
          {!message && (
            <p className="shortcut">
              {paused ? (
                t('Control en pausa')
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
