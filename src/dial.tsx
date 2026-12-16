import { useState } from 'react'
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

type Props = {
  label: string
  action: () => void
  disabled?: boolean
  mode: 'send' | 'pause' | 'resume' | 'paused'
}
export function Dial({ label, action, disabled, mode }: Props) {
  const t = useTranslation()
  const [pulse, setPulse] = useState(0)
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={'dial ' + mode + (mode === 'send' || mode === 'paused' ? ' clicker' : '')}
      disabled={disabled}
      aria-keyshortcuts={mode === 'send' ? 'Space' : undefined}
      onClick={() => {
        if (mode === 'send') setPulse((prev) => prev + 1)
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
    </button>
  )
}
