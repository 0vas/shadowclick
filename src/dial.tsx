import { Shuriken } from './weapons'
import { useEffect, useState } from 'react'
import { useTranslation } from './i18n'
import { Crest } from './poster'
import { Pause, Play } from 'lucide-react'

export function Pointer() {
  return (
    <svg viewBox="0 0 76 76" aria-hidden="true" className="pointer">
      <path
        d="M24 27Q22 22 27 24L68 41Q73 43 68 45L51 50Q49 51 48 53L43 68Q41 73 39 68Z"
        fill="currentColor"
      />
      <path
        d="M16 16L9 9M29 12L31 3M12 29L3 31"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="5"
      />
    </svg>
  )
}

export type ClickEffect = 'alternate' | 'shuriken' | 'kunai' | 'pulse'
type Weapon = 'shuriken' | 'kunai'

function Projectile({ kind }: { kind: Weapon }) {
  return (
    <svg className={kind} viewBox="-20 -20 40 40" strokeLinejoin="round">
      {kind === 'shuriken' ? (
        <Shuriken />
      ) : (
        <>
          <circle cx="-15" r="3.2" fill="none" stroke="#1c1135" strokeWidth="2.8" />
          <path d="M-12-2H-3V2H-12Z" fill="#7a37db" stroke="#1c1135" />
          <path d="M-11-2L-9 2M-8-2L-6 2" stroke="#dab9ff" strokeWidth="1.2" />
          <path fill="#1c1135" stroke="#1c1135" d="M-4 0L1-7 19 0 1 7Z" />
          <path fill="#fff2d5" d="M-2 0L1-6 16 0 2-2Z" />
          <path fill="#9d72ff" d="M-2 0L2 1 16 0 1 5Z" />
          <path d="M-4-4V4" stroke="#ffc578" strokeWidth="2" />
        </>
      )}
    </svg>
  )
}

function Volley({ kind, done }: { kind: Weapon; done: () => void }) {
  return (
    <span
      className="volley"
      data-kind={kind}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) done()
      }}
    >
      {['left', 'right'].map((side) => (
        <span className={'wing ' + side} key={side}>
          {(kind === 'shuriken' ? ['center'] : ['high', 'center', 'low']).map((lane) => (
            <span className={'lane ' + lane} key={lane}>
              <span className="dart">
                <Projectile kind={kind} />
              </span>
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

type Props = {
  label: string
  action: () => void
  disabled?: boolean
  effect?: ClickEffect
  mode: 'send' | 'pause' | 'resume' | 'paused'
}
export function Dial({ label, action, disabled, mode, effect = 'pulse' }: Props) {
  const t = useTranslation()
  const [pulse, setPulse] = useState(0)
  const [weapon, setWeapon] = useState<Weapon>()
  useEffect(() => {
    if (mode !== 'send') setWeapon(undefined)
  }, [mode])
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={'dial ' + mode + (mode === 'send' || mode === 'paused' ? ' clicker' : '')}
      disabled={disabled}
      aria-keyshortcuts={mode === 'send' ? 'Space' : undefined}
      onClick={() => {
        if (mode === 'send') {
          setPulse((prev) => prev + 1)
          if (effect !== 'pulse' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setWeapon(effect === 'alternate' ? (pulse % 2 ? 'kunai' : 'shuriken') : effect)
          } else setWeapon(undefined)
        }
        action()
      }}
      onKeyDown={(e) => {
        if (e.repeat) e.preventDefault()
      }}
    >
      {pulse > 0 && mode === 'send' && <span key={pulse} className="pulse" aria-hidden="true" />}
      <span key={'seal-' + pulse} className="seal" aria-hidden="true" />
      <Crest />
      <span key={'face-' + pulse} className="key">
        {mode === 'resume' ? (
          <Play />
        ) : mode === 'pause' || mode === 'paused' ? (
          <Pause />
        ) : (
          <Pointer />
        )}
        <span>{mode === 'pause' ? t('Pausar') : mode === 'resume' ? t('Reanudar') : label}</span>
      </span>
      {mode === 'send' && weapon && (
        <Volley key={'volley-' + pulse} kind={weapon} done={() => setWeapon(undefined)} />
      )}
    </button>
  )
}
