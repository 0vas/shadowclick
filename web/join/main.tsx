import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Laptop,
  LoaderCircle,
  LockKeyhole,
  Moon,
  QrCode,
  Sun,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { LanguageContext, translator, type Language } from '../../src/i18n'
import { Crest, Wordmark } from '../../src/poster'
import { GuestControl } from '../../src/guest'
import { Session, cleanName, initial, type Status } from '../../src/session'
import { browserBridge, parseInvite, canJoin } from './bridge'
import '../../src/style.css'
import './remote.css'

const invite = parseInvite(location.hash.slice(1))
history.replaceState(null, '', location.pathname)
// Pasting another invitation into this tab only changes the fragment.
window.addEventListener('hashchange', () => {
  if (location.hash) location.reload()
})
const link = invite ? 'https://0vas.github.io/shadowclick/join/#' + invite.token : ''

function Remote() {
  const [lang, language] = useState<Language>(/^es\b/i.test(navigator.language) ? 'es' : 'en')
  const es = lang === 'es'
  const t = translator(lang)
  const [dark, theme] = useState(matchMedia('(prefers-color-scheme: dark)').matches)
  const [name, setName] = useState('')
  const [status, update] = useState<Status>()
  const [qr, setQr] = useState(false)
  const [copied, copy] = useState(false)
  const [manual, showLink] = useState(false)
  const session = useRef<Session | null>(null)
  const live = status?.phase === 'active' || status?.phase === 'paused'
  const ended = status?.phase === 'ended'
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.title = es ? 'ShadowClick · Mando' : 'ShadowClick · Remote'
  }, [lang, dark])
  useEffect(() => {
    const close = () => session.current?.end()
    const key = (e: KeyboardEvent) => {
      if (
        e.code !== 'Space' ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        (e.target as HTMLElement).closest('input,button,a')
      )
        return
      e.preventDefault()
      if (!e.repeat) session.current?.click()
    }
    window.addEventListener('pagehide', close)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pagehide', close)
      window.removeEventListener('keydown', key)
    }
  }, [])
  function join() {
    if (!invite?.online || !cleanName(name) || session.current) return
    const { host, key } = invite
    const bridge = browserBridge(invite, () => room.end('No se pudo verificar la conexión.'))
    const room: Session = new Session(
      'guest',
      key,
      update,
      cleanName(name),
      { host, key, online: true, endpoint: host },
      bridge,
    )
    session.current = room
    update(initial)
    void room.open().catch(() => room.end('No se pudo verificar la conexión.'))
  }
  function leave() {
    session.current?.end()
    session.current = null
    update(undefined)
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      copy(true)
      setTimeout(() => copy(false), 2000)
    } catch {
      showLink(true)
    }
  }
  return (
    <LanguageContext.Provider value={lang}>
      <div className="pocket">
        <div className="band">
          <Crest />
          <strong>ShadowClick</strong>
          <button
            aria-label={es ? 'Cambiar a inglés' : 'Switch to Spanish'}
            onClick={() => language(es ? 'en' : 'es')}
          >
            {es ? 'EN' : 'ES'}
          </button>
          <button aria-label={es ? 'Cambiar tema' : 'Change theme'} onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
        {!status && !qr && (
          <>
            <Wordmark />
            <main className="entry">
              {!invite ? (
                <>
                  <h1>{es ? 'Invitación incompleta' : 'Incomplete invitation'}</h1>
                  <p>
                    {es
                      ? 'Abre el enlace completo que te envió quien presenta.'
                      : 'Open the complete link your presenter shared.'}
                  </p>
                </>
              ) : (
                <>
                  {invite.online && !canJoin ? (
                    <>
                      <h1>{es ? 'Abre el enlace en otro navegador' : 'Open in another browser'}</h1>
                      <p>
                        {es
                          ? 'Copia el enlace y ábrelo en Safari o Chrome para usar el mando.'
                          : 'Copy the link and open it in Safari or Chrome to use the remote.'}
                      </p>
                    </>
                  ) : invite.online ? (
                    <>
                      <h1>{es ? 'Únete a la sala' : 'Join the room'}</h1>
                      <p>
                        {es
                          ? 'Controla la presentación por Internet sin instalar nada.'
                          : 'Control the presentation from this browser. No installation needed.'}
                      </p>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          join()
                        }}
                      >
                        <label htmlFor="name">{t('Tu nombre')}</label>
                        <input
                          id="name"
                          autoComplete="given-name"
                          maxLength={28}
                          placeholder={es ? 'Ej. Alex' : 'e.g. Alex'}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                        <button className="primary" disabled={!cleanName(name)}>
                          {es ? 'Unirme desde el navegador' : 'Join in browser'} <ArrowRight />
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      <h1>{es ? 'Sala local' : 'Local room'}</h1>
                      <p>
                        {es
                          ? 'Esta sala de red local requiere la app de escritorio y la misma red. Para entrar desde el navegador, pide una sala de Internet.'
                          : 'This room requires the desktop app and the same network. Ask for an Internet room to join in a browser.'}
                      </p>
                    </>
                  )}
                  <a
                    className={invite.online ? 'outline' : 'primary'}
                    href={'shadowclick://join/#' + invite.token}
                  >
                    <Laptop />
                    {es ? 'Abrir ShadowClick' : 'Open ShadowClick'}
                  </a>
                  <div className="extras">
                    {invite.online && (
                      <button onClick={() => setQr(true)}>
                        <QrCode />
                        {es ? 'Mostrar QR' : 'Show QR'}
                      </button>
                    )}
                    <button onClick={copyLink}>
                      {copied ? <Check /> : <Copy />}
                      {copied ? t('Copiado') : es ? 'Copiar enlace' : 'Copy link'}
                    </button>
                  </div>
                  {manual && (
                    <input
                      readOnly
                      value={link}
                      onFocus={(e) => e.target.select()}
                      aria-label={es ? 'Invitación' : 'Invitation'}
                      autoFocus
                    />
                  )}
                </>
              )}
            </main>
          </>
        )}
        {qr && (
          <main className="state">
            <h1>{es ? 'Escanea para unirte' : 'Scan to join'}</h1>
            <QRCodeSVG
              value={link}
              marginSize={4}
              size={256}
              level="M"
              role="img"
              aria-label={es ? 'QR de la sala' : 'Room QR'}
            />
            <p>
              {es
                ? 'Muestra este código solo a tus ponentes.'
                : 'Only show this code to your speakers.'}
            </p>
            <button className="outline" onClick={() => setQr(false)}>
              <ArrowLeft />
              {es ? 'Volver' : 'Back'}
            </button>
          </main>
        )}
        {status && (
          <main className={live ? 'remote' : 'state'}>
            {status.phase === 'opening' && (
              <>
                <LoaderCircle className="spin" />
                <h1>{t('Conectando…')}</h1>
              </>
            )}
            {ended && <h1>{t('Sesión finalizada')}</h1>}
            <GuestControl
              status={status}
              click={() => session.current?.click()}
              effect="alternate"
              unlock={(v) => void session.current?.unlock(v)}
            />
            {live && !status.message && (
              <p className="touchHelp">
                {status.phase === 'paused'
                  ? t('Control en pausa')
                  : es
                    ? 'Toca el botón para avanzar'
                    : 'Tap the button to advance'}
              </p>
            )}
            {status.message && <p role="status">{t(status.message)}</p>}
            {ended && (
              <p>
                {es
                  ? 'Si la sala sigue abierta, vuelve a entrar. Si hace falta, abre el enlace en Safari o Chrome.'
                  : 'If the room is still open, join again. If needed, open the link in Safari or Chrome.'}
              </p>
            )}
            <button className="end" onClick={leave}>
              {ended ? (es ? 'Volver' : 'Back') : t('Salir de la sala')}
            </button>
          </main>
        )}
        {invite?.online && (
          <footer>
            <LockKeyhole />
            {es ? 'Cifrado de extremo a extremo' : 'End-to-end encryption'}
          </footer>
        )}
      </div>
    </LanguageContext.Provider>
  )
}
if (window.top === window.self) createRoot(document.getElementById('root')!).render(<Remote />)
