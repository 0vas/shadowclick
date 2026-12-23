import { Shuriken } from './weapons'
import { useEffect, useState, useRef, type CSSProperties } from 'react'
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

// Angle clockwise from noon, radial offset, scale and spin.
type Piece = [Weapon, number, number, number, number]
const star = (a: number, r = 46, size = 1, spin = 220): Piece => ['shuriken', a, r, size, spin]
const blade = (a: number, r = 42, size = 1.1): Piece => ['kunai', a, r, size, 0]
const patterns = [
  [star(0, 0, 3.48)],
  [blade(-45), blade(44)],
  [star(-42, 46, 1.3, -225)],
  [blade(-32), blade(0, 45, 1.3), blade(32)],
  [star(-54), star(53, 46, 1, -250)],
  [blade(-65), star(31)],
  [star(0, 0, 3.35, -155), star(45, 0, 3.35, 155)],
  [blade(-120), blade(-60), blade(-15)],
  [star(-66, 45, 0.8), star(-29), star(8, 46, 1.25)],
  [star(-42), blade(20), blade(51)],
]
function Reveal({ pieces, done }: { pieces: Piece[]; done: () => void }) {
  return (
    <span
      className="dialReveal"
      aria-hidden="true"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) done()
      }}
    >
      {pieces.map(([kind, angle, r, size, spin], i) => (
        <span
          key={i}
          style={
            {
              transform:
                'rotate(' + (angle - 90) + 'deg) translateX(' + r + '%) scale(' + size + ')',
              '--spin': spin + 'deg',
            } as CSSProperties
          }
        >
          <Projectile kind={kind} />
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
  const [weapon, setWeapon] = useState<Piece[]>()
  const next = useRef(2),
    last = useRef<Piece[]>(undefined)
  const press = useRef<[number, number] | null>(null)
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
      onPointerDown={(e) => {
        press.current = [e.clientX, e.clientY]
      }}
      onClick={(e) => {
        if (
          mode === 'send' &&
          e.detail &&
          press.current &&
          Math.hypot(e.clientX - press.current[0], e.clientY - press.current[1]) > 12
        )
          return
        if (mode === 'send') {
          setPulse((prev) => prev + 1)
          if (
            pulse + 1 >= next.current &&
            effect !== 'pulse' &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches
          ) {
            const choices = patterns.filter(
              (p) =>
                p !== last.current &&
                (effect === 'alternate' || p.every(([kind]) => kind === effect)),
            )
            last.current = choices[Math.floor(Math.random() * choices.length)]
            setWeapon(last.current)
            next.current = pulse + 4 + Math.floor(Math.random() * 3)
          }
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
      {mode === 'send' && weapon && <Reveal pieces={weapon} done={() => setWeapon(undefined)} />}
    </button>
  )
}
