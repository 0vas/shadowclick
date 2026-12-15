import { useEffect, useRef, useState } from 'react'
import { Check, Link, LockKeyhole } from 'lucide-react'
import QRCode from 'qrcode'
import { controller, inviteLink } from './auth'

export function Invitation({ code }: { code: string }) {
  const [error, fail] = useState('')
  const [copied, copy] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const url = inviteLink(code)
  useEffect(() => {
    const target = canvas.current!
    QRCode.toCanvas(target, url, { scale: 12, margin: 4, errorCorrectionLevel: 'M' })
      .then(() => target.removeAttribute('style'))
      .catch(() => fail('No se pudo mostrar el QR. Copia el enlace.'))
  }, [url])
  return (
    <div className="qr">
      <canvas ref={canvas} role="img" aria-label="QR de la sala" />
      <strong>
        <LockKeyhole />
        {new URL(controller).hostname}
      </strong>
      <p>Escanea el QR desde cualquier red. Comparte el enlace solo con tus ponentes.</p>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary wide"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            copy(true)
            setTimeout(() => copy(false), 1800)
          } catch {
            fail('No se pudo copiar el enlace.')
          }
        }}
      >
        {copied ? <Check /> : <Link />}
        {copied ? 'Copiado' : 'Copiar enlace'}
      </button>
    </div>
  )
}
