import { Check, Hand, Link, Share2, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { encode } from 'uqr'
import { Crest } from '../poster'
import { useTranslation } from '../i18n'
import { RoomCode } from './room-code'
import './scan-room.css'

export function ScanRoom({ invitation, close }: { invitation: string; close?: () => void }) {
  const web = !!close
  const t = useTranslation()
  const code = useMemo(() => encode(invitation, { ecc: 'Q', border: 4 }), [invitation])
  const matrix = code.data
  const canvas = useRef<HTMLCanvasElement>(null)
  const control = useRef<((state: boolean) => void) | null>(null)
  const [qr, setQR] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [flat, showCode] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const [sound, setSound] = useState(false)
  const current = useRef(false)
  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const controller = new AbortController()
    const { signal } = controller
    function skip() {
      if (signal.aborted) return
      controller.abort()
      control.current = null
      setFallback(true)
    }
    surface.addEventListener('webglcontextlost', skip, { signal })
    const timeout = setTimeout(skip, 6000)
    try {
      if (!surface.getContext('webgl2', { alpha: true, antialias: true })) skip()
      else
        void import('./stage')
          .then(({ mount }) => {
            if (signal.aborted) return
            control.current = mount(surface, matrix, current.current, signal, showCode)
            clearTimeout(timeout)
            setLoaded(true)
          })
          .catch(skip)
    } catch {
      skip()
    }
    return () => {
      clearTimeout(timeout)
      controller.abort()
      control.current = null
      void audio.current?.close()
      audio.current = null
    }
  }, [matrix])
  useEffect(() => {
    if (!web) return
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') close?.()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [web, close])
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(id)
  }, [copied])
  function chime() {
    if (!window.AudioContext) return
    const ctx = (audio.current ??= new AudioContext())
    void ctx.resume()
    for (const [i, hz] of [659, 988, 1318].entries()) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      const start = ctx.currentTime + i * 0.085
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.05, start + 0.018)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.85)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.86)
    }
  }
  function toggle() {
    current.current = !qr
    setQR(!qr)
    control.current?.(!qr)
    if (sound) chime()
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(invitation)
      setCopied(true)
    } catch {
      setManual(true)
    }
  }
  async function send() {
    if (!navigator.share) return copy()
    try {
      await navigator.share({ title: 'ShadowClick', url: invitation })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) await copy()
    }
  }
  const action = qr ? t('Toca para ver la shuriken') : t('Toca la shuriken para ver el QR')
  return (
    <div className={'roomScan' + (web ? ' online' : ' embedded')}>
      {web && (
        <div className="scanBar">
          <button aria-label={t('Volver')} onClick={close}>
            <X />
          </button>
          <strong>
            <Crest /> ShadowClick
          </strong>
          <button
            aria-label={t('Activar sonido')}
            aria-pressed={sound}
            onClick={() => {
              if (!sound) chime()
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      )}
      <div className="scanArea">
        <div className="scanSquare" data-view={flat || fallback ? 'code' : 'blade'}>
          {!fallback && <canvas key={invitation} ref={canvas} aria-hidden="true" />}
          {(flat || fallback) && <RoomCode code={code} />}
          {!loaded && !fallback && <span role="status">{t('Preparando la invitación…')}</span>}
        </div>
        {fallback ? (
          <span>{t('Escanea para unirte')}</span>
        ) : (
          <button className="reveal" disabled={!loaded} onClick={toggle}>
            <span>
              <Hand />
              {action}
            </span>
          </button>
        )}
      </div>
      {web && (
        <div className="scanActions">
          {manual ? (
            <input
              aria-label={t('Copiar enlace')}
              autoFocus
              readOnly
              onFocus={(e) => e.target.select()}
              value={invitation}
            />
          ) : (
            <button className="scanLink" aria-label={t('Copiar enlace')} onClick={copy}>
              {copied ? <Check /> : <Link />}
              <span aria-live="polite">{copied ? t('Copiado') : invitation.split('#')[0]}</span>
            </button>
          )}
          <button className="scanShare" onClick={send}>
            <Share2 />
            {t('Compartir')}
          </button>
        </div>
      )}
    </div>
  )
}
