import { roomProvider } from './invitation'
import { useTranslation } from './i18n'
import type { BackMode } from './preferences'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ShieldCheck, Radio, ArrowRight } from 'lucide-react'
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
const threshold = 32
function BackControl({ disabled, send, mode }: { disabled: boolean; send: () => void; mode: BackMode }) {
  const t = useTranslation()
  const [pointer] = useState(() => matchMedia('(pointer: coarse)'))
  const [touch, setTouch] = useState(pointer.matches)
  useEffect(() => {
    const update = () => setTouch(pointer.matches)
    pointer.addEventListener('change', update)
    return () => pointer.removeEventListener('change', update)
  }, [pointer])
  const swipe = mode === 'auto' ? touch : mode === 'swipe'
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const [distance, move] = useState(0)
  function reset() {
    start.current = null
    move(0)
  }
  function drag(e: React.PointerEvent) {
    const p = start.current
    if (!p || p.id !== e.pointerId) return
    const dx = p.x - e.clientX
    const dy = Math.abs(p.y - e.clientY)
    if (dy > 16 && dy * 1.4 >= Math.abs(dx)) return reset()
    return Math.max(0, dx)
  }
  if (!swipe) {
    return (
      <button
        type="button"
        className="backButton outline"
        disabled={disabled}
        onClick={send}
        aria-keyshortcuts="ArrowLeft"
      >
        <ArrowLeft aria-hidden="true" /> {t('Retroceder')}
      </button>
    )
  }
  const progress = Math.min(distance / threshold, 1)
  return (
    <button
      type="button"
      className="slideBack backThumb"
      disabled={disabled}
      aria-label={t('Desliza atrás')}
      aria-keyshortcuts="ArrowLeft"
      data-ready={distance >= threshold}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
      }}
      onPointerMove={(e) => {
        const dx = drag(e)
        if (dx !== undefined) move(dx)
      }}
      onPointerUp={(e) => {
        if (start.current?.id !== e.pointerId) return
        const dx = drag(e)
        reset()
        if (!disabled && dx !== undefined && dx >= threshold) send()
      }}
      onLostPointerCapture={reset}
      onPointerCancel={reset}
      onBlur={reset}
      onKeyDown={(e) => {
        if (e.repeat || e.code === 'Space') e.preventDefault()
      }}
      onClick={(e) => {
        if (e.detail === 0) send()
      }}
    >
      <span>{distance >= threshold ? t('Suelta para volver') : t('Desliza atrás')}</span>
      <span className="handle" style={{ right: `calc(3px + (100% - 50px) * ${progress})` }}>
        <ArrowLeft aria-hidden="true" />
      </span>
    </button>
  )
}
export function GuestControl({
  status,
  click,
  effect,
  backMode,
  unlock,
}: {
  status: Status
  click: (back?: boolean) => void
  backMode: BackMode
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
            <BackControl mode={backMode} key={backMode + canClick} disabled={!canClick} send={() => click(true)} />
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
