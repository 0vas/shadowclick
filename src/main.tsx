import { Preferences, usePreferences } from './preferences'
import { Settings, MessageCircle } from 'lucide-react'
import { useTranslation, LanguageContext } from './i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CircleHelp,
  Copy,
  Globe,
  Laptop,
  LockKeyhole,
  Pin,
  Minus,
  LogIn,
  Play,
  Plus,
  X,
  LoaderCircle,
  AppWindow,
  Presentation,
  LockOpen,
  Users,
} from 'lucide-react'
import { Dial } from './dial'
import { Crest, Wordmark } from './poster'
import { JoinForm, GuestControl } from './guest'
import { Picker, Permissions } from './picker'
import { Session, initial, cleanName, capacity, type Status } from './session'
import { createInvite, type Role } from './auth'
import './style.css'

const desktop = window.desktop
const mac = desktop?.platform === 'darwin'
const shortcut = mac ? '⌘ ⇧ ' : 'Ctrl + Shift + '
const scopes = [
  {
    name: 'Pestaña',
    icon: Globe,
    value: 'tab',
  },
  {
    name: 'Aplicación',
    icon: AppWindow,
    value: 'app',
  },
  {
    name: 'Pantalla completa',
    icon: Laptop,
    value: 'desktop',
  },
] as const
type Screen = 'home' | 'create' | 'join' | 'session'
type Modal = 'settings' | 'help' | 'privacy'
const modals = {
  settings: 'Preferencias',
  help: 'Cómo funciona',
  privacy: 'Seguridad de la sesión',
}

function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const t = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <button className="round close" aria-label={t('Cerrar')} onClick={close}>
          <X size={18} />
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </dialog>
  )
}

function App() {
  const preferences = usePreferences()
  const { t, locale } = preferences
  const [shareHint, setShareHint] = useState('')
  async function share() {
    setShareHint('')
    try {
      const result = await desktop!.shareWhatsApp()
      if (result === 'web') setShareHint('Pega el enlace en WhatsApp Web.')
    } catch {
      setShareHint('No se pudo abrir WhatsApp. Copia el enlace.')
    }
  }
  const [page, go] = useState<Screen>('home')
  const [modal, show] = useState<Modal>()
  const [pinned, pin] = useState(false)
  const [managing, manage] = useState(false)
  const [preview, demo] = useState(0)
  const [name, setName] = useState('')
  const [scope, select] = useState<Scope>('tab')
  const [practice, practiceSet] = useState(false)
  const [destinationName, setDestination] = useState('')
  const [access, ask] = useState(!!desktop?.permissions)
  const [url, urlSet] = useState('')
  const [code, codeSet] = useState('')
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [role, roleSet] = useState<Role>('host')
  const [copied, copySet] = useState(false)
  const [showCode, reveal] = useState(false)
  const [status, update] = useState<Status>(initial)
  const session = useRef<Session | null>(null)
  const operation = useRef(0)
  const selected = scopes.find((item) => item.value === scope)!
  const host = role === 'host'
  const destination =
    scope === 'tab' ? (practice ? t('Presentación de práctica') : url) : t(selected.name)
  const { phase, count, message, ready } = status
  const active = phase === 'active'
  const paused = phase === 'paused'
  const canClick = active && !host && ready
  const full = active || paused
  const room = host && (phase === 'lobby' || full)
  const panel = room && (!full || managing)
  const setup = panel || page === 'create' || page === 'join'
  const layout = access
    ? 'setup'
    : page === 'create'
      ? 'picker'
      : setup
        ? 'setup'
        : full
          ? host
            ? 'host'
            : 'guest'
          : 'home'
  const admitted = status.members.filter((m) => m.approved).length
  const pending = status.members.length - admitted

  useEffect(
    () =>
      desktop?.onInvite?.((url) => {
        if (session.current) return
        operation.current++
        void desktop.stop()
        fail('')
        wait(false)
        show(undefined)
        codeSet(url)
        go('join')
      }),
    [],
  )
  useEffect(() => {
    if (!full) manage(false)
  }, [full])
  useEffect(
    () =>
      desktop?.onStop(() =>
        session.current?.end('La sesión terminó. Comprueba la conexión o pide otra invitación.'),
      ),
    [],
  )
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        modal ||
        !canClick ||
        e.repeat ||
        e.code !== 'Space' ||
        (e.target as HTMLElement).closest('button, input')
      )
        return
      e.preventDefault()
      session.current?.click()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [canClick, modal])

  function back() {
    operation.current++
    if (busy && page === 'create') {
      void desktop?.cancelOpen()
      wait(false)
      fail('')
      return
    }
    if (page === 'create') void desktop?.stop()
    session.current?.end()
    session.current = null
    update(initial)
    wait(false)
    fail('')
    codeSet('')
    setShareHint('')
    copySet(false)
    reveal(false)
    manage(false)
    demo(0)
    go('home')
  }

  function connect(role: Role, network: Connection) {
    fail('')
    roleSet(role)
    codeSet(network.invitation || network.key)
    update(initial)
    go('session')
    const client = new Session(role, network.key, update, cleanName(name), network)
    session.current = client
    client.open().catch(() => client.end('No pudimos iniciar el canal seguro.'))
  }

  async function create(choice: Target, host: string, title: string) {
    if (!desktop) return fail('Abre la aplicación de escritorio para recibir clics.')
    const id = ++operation.current
    wait(true)
    fail('')
    try {
      const result = await desktop.prepare(choice)
      if (id !== operation.current) return
      if (result) return fail(result)
      const network = await desktop.openRoom(host, createInvite())
      if (id !== operation.current) return
      select(choice.scope)
      practiceSet(choice.practice)
      urlSet(choice.url)
      setDestination(title)
      connect('host', network)
    } catch {
      if (id !== operation.current) return
      fail(
        host === 'internet'
          ? 'Ambos túneles fallaron. Reintenta o elige Red local.'
          : 'Revisa la red y el puerto TCP 7443.',
      )
    } finally {
      if (id === operation.current) wait(false)
    }
  }

  async function join() {
    if (typeof RTCPeerConnection === 'undefined')
      return fail('Abre el enlace en un navegador compatible con WebRTC.')
    if (!cleanName(name)) return fail('Escribe tu nombre para que el anfitrión te reconozca.')
    const id = ++operation.current
    try {
      const network = await desktop?.joinRoom(code.trim())
      if (id !== operation.current) return
      if (!network) return fail('Pega la invitación completa de ShadowClick para escritorio.')
      connect('guest', network)
    } catch {
      fail('No se pudo verificar la invitación.')
    }
  }

  async function copy() {
    try {
      await desktop!.copy(code)
      copySet(true)
      setTimeout(() => copySet(false), 2000)
    } catch {
      fail('Selecciona y copia el código manualmente.')
    }
  }

  const targetLabel =
    destinationName ||
    (scope === 'tab' && !practice && url && room ? new URL(destination).hostname : destination)
  const toolbar = page === 'create' || page === 'join' || (managing && full)
  const people = pending
    ? pending + t(' en espera')
    : admitted + 1 + '/' + capacity + t(' ponentes')
  return (
    <LanguageContext.Provider value={locale}>
      <div className={'shell ' + layout + (desktop ? ' native' : '')}>
        <header>
          <div className="barCrest">
            <Crest />
          </div>
          {desktop && !mac && (
            <div className="system">
              <button
                aria-label={t('Cerrar ventana')}
                title={t('Cerrar ventana')}
                onClick={() => desktop.close()}
              >
                <X />
              </button>
              <button
                aria-label={t('Minimizar')}
                title={t('Minimizar')}
                onClick={() => desktop.minimize()}
              >
                <Minus />
              </button>
            </div>
          )}
          <div className="tools">
            <button
              title={t('Preferencias')}
              aria-label={t('Preferencias')}
              onClick={() => show('settings')}
            >
              <Settings />
            </button>
            {desktop && (
              <button
                className="pin"
                aria-pressed={pinned}
                aria-label={pinned ? t('Dejar de fijar') : t('Fijar encima')}
                title={pinned ? t('Dejar de fijar') : t('Fijar encima')}
                onClick={async (e) => {
                  if (e.detail) e.currentTarget.blur()
                  pin(await desktop.pin(!pinned))
                }}
              >
                <Pin />
              </button>
            )}
            <button
              aria-label={t('Cómo funciona')}
              title={t('Cómo funciona')}
              onClick={() => show('help')}
            >
              <CircleHelp />
            </button>
          </div>
        </header>
        {access ? (
          <Permissions done={() => ask(false)} />
        ) : page === 'home' ? (
          <main className="homePage">
            <h1 aria-label="ShadowClick">
              <button
                className="illustration"
                aria-label={t('Probar botón')}
                title={t('Haz un clic de prueba')}
                onClick={() => demo((n) => n + 1)}
              >
                <Wordmark pulse={preview} />
              </button>
            </h1>
            <p className="tagline" aria-live="polite">
              {preview ? t('Clic de prueba · ') + preview : t('Mando para presentaciones')}
            </p>
            <div className="actions">
              <button className="primary" onClick={() => go('create')}>
                <Plus />
                {t('Crear sala')}
              </button>
              <button className="outline" onClick={() => go('join')}>
                <LogIn />
                {t('Unirme a una sala')}
              </button>
            </div>
            <button className="privacy" onClick={() => show('privacy')}>
              <LockKeyhole />
              {t('Cifrado de extremo a extremo')}
            </button>
          </main>
        ) : (
          <main
            className={
              page === 'create'
                ? 'pickerPage'
                : panel
                  ? 'room'
                  : full
                    ? 'remote'
                    : page === 'session'
                      ? 'state'
                      : 'flow'
            }
          >
            {toolbar && (
              <button className="back" onClick={full ? () => manage(false) : back}>
                <ArrowLeft />
                {full ? t('Volver al mando') : busy ? t('Cancelar') : t('Inicio')}
              </button>
            )}
            {page === 'create' && (
              <Picker
                busy={busy}
                error={error}
                clear={() => fail('')}
                create={create}
                access={() => ask(true)}
              />
            )}
            {page === 'join' && (
              <>
                <JoinForm {...{ name, setName, code, codeSet, fail, join }} />
              </>
            )}
            {page === 'session' && (
              <>
                {phase === 'opening' && (
                  <>
                    <LoaderCircle className="spin" />
                    <h1>{t('Conectando…')}</h1>
                  </>
                )}
                {full && host && !managing && (
                  <>
                    <div className="signal" role="status" aria-live="polite">
                      <i className={paused ? 'idle' : ''} />
                      {active ? t('En vivo') : t('En pausa')}
                      <span>·</span>
                      {count} {count === 1 ? t('clic') : t('clics')}
                    </div>
                    <Dial
                      label={active ? t('Pausar clics') : t('Reanudar clics')}
                      action={() => (active ? session.current?.pause() : session.current?.start())}
                      disabled={!admitted || status.busy}
                      mode={active ? 'pause' : 'resume'}
                    />
                    {message ? (
                      <p role="status">{t(message)}</p>
                    ) : active && scope !== 'tab' ? (
                      <p className="shortcut">
                        {t('Deja la presentación al frente y el puntero sobre la diapositiva.')}
                      </p>
                    ) : null}
                    <div className="remoteTools">
                      <button
                        aria-label={t('Gestionar ponentes')}
                        className={'outline' + (pending ? ' attention' : '')}
                        onClick={() => manage(true)}
                      >
                        <Users />
                        {people}
                      </button>
                      {scope === 'tab' && !destinationName && (
                        <button
                          className="outline deck"
                          aria-label={t('Ver presentación')}
                          title={t('Ver presentación')}
                          onClick={() => desktop?.present()}
                        >
                          <Presentation />
                        </button>
                      )}
                    </div>
                    <button className="end" onClick={back}>
                      {t('Cerrar sala')}
                    </button>
                  </>
                )}
                {panel && (
                  <>
                    <div className="roomhead">
                      <div>
                        <h1>
                          {full ? t('Ponentes') : t('Tu sala')}
                          <Crest />
                        </h1>
                        <span className="meta">
                          <selected.icon />
                          <span title={targetLabel}>{targetLabel}</span>
                        </span>
                      </div>
                      <button
                        className="outline lock"
                        aria-label={status.locked ? t('Abrir admisión') : t('Bloquear acceso')}
                        title={status.locked ? t('Abrir admisión') : t('Bloquear acceso')}
                        onClick={() => {
                          reveal(false)
                          setShareHint('')
                          session.current?.lock()
                        }}
                      >
                        {status.locked ? (
                          <>
                            <LockKeyhole />
                            {t('Abrir')}
                          </>
                        ) : (
                          <>
                            <LockOpen />
                            {t('Bloquear')}
                          </>
                        )}
                      </button>
                    </div>
                    {!status.locked && (
                      <>
                        <div className="invite">
                          {full && !showCode ? (
                            <button onClick={() => reveal(true)}>{t('Mostrar código')}</button>
                          ) : (
                            <code>{code}</code>
                          )}
                          {full && showCode && (
                            <button
                              title={t('Ocultar código')}
                              aria-label={t('Ocultar código')}
                              onClick={() => reveal(false)}
                            >
                              <X />
                            </button>
                          )}
                          <button
                            className="whatsapp"
                            onClick={share}
                            title={t('Compartir por WhatsApp')}
                            aria-label={t('Compartir por WhatsApp')}
                          >
                            <MessageCircle />
                            WhatsApp
                          </button>
                          <button
                            className="copy"
                            title={copied ? t('Copiado') : t('Copiar código')}
                            aria-label={copied ? t('Copiado') : t('Copiar código')}
                            onClick={copy}
                          >
                            {copied ? <Check /> : <Copy />}
                          </button>
                        </div>
                        <p className="serverHint" aria-live="polite">
                          {shareHint
                            ? t(shareHint)
                            : code.includes('.app.lhr.life/')
                              ? 'Internet · localhost.run'
                              : code.includes('.trycloudflare.com/')
                                ? t('Internet · Enlace privado')
                                : t('Red local · Solo en la misma red')}
                        </p>
                      </>
                    )}
                    <div className="rosterTitle">
                      <span>
                        <Users />
                        {t('Ponentes ·')} {admitted + 1}/{capacity}
                      </span>
                      <span>{pending ? pending + t(' en espera') : count + t(' clics')}</span>
                    </div>
                    {pending > 0 && <p className="hint">{t('Comparen los números por voz.')}</p>}
                    <div className="roster">
                      {status.members.length === 0 ? (
                        <div className="empty">
                          <p>
                            {status.locked
                              ? t('La admisión está cerrada.')
                              : t('Esperando a los demás ponentes…')}
                          </p>
                          <p className="hint">
                            {status.locked
                              ? t('Abre la admisión para recibir solicitudes.')
                              : t('Comparte la invitación en privado.')}
                          </p>
                        </div>
                      ) : (
                        status.members.map((m) => (
                          <div key={m.id} className="person">
                            <span className="personName">
                              <i aria-hidden="true">{m.name.charAt(0).toUpperCase()}</i>
                              <b>{m.name}</b>
                            </span>
                            {!m.approved && <span className="number">{m.number}</span>}
                            {m.approved ? (
                              <span className="meta admitted">
                                <Check />
                                {m.count} {m.count === 1 ? t('clic') : t('clics')}
                              </span>
                            ) : (
                              <button
                                className="primary"
                                aria-label={t('Admitir a ') + m.name}
                                title={t('Admitir a ') + m.name}
                                onClick={() => session.current?.admit(m.id)}
                              >
                                <Check />
                              </button>
                            )}
                            <button
                              className="round"
                              title={m.approved ? t('Retirar') : t('Rechazar')}
                              aria-label={
                                (m.approved ? t('Retirar a ') : t('Rechazar a ')) + m.name
                              }
                              onClick={() => session.current?.remove(m.id)}
                            >
                              <X />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="roomControls">
                      <button
                        className="primary"
                        disabled={(!active && !admitted) || status.busy}
                        onClick={() => {
                          if (active) session.current?.pause()
                          else session.current?.start()
                          if (full) manage(false)
                        }}
                      >
                        {active ? (
                          t('Pausar clics')
                        ) : (
                          <>
                            <Play />
                            {paused ? t('Reanudar clics') : t('Iniciar presentación')}
                          </>
                        )}
                      </button>
                      {!full && (
                        <button className="end" onClick={back}>
                          {t('Cerrar sala')}
                        </button>
                      )}
                    </div>
                  </>
                )}
                {!host && <GuestControl status={status} click={() => session.current?.click()} />}
                {phase === 'ended' && (
                  <>
                    <Crest />
                    <h1>{t('Sesión finalizada')}</h1>
                  </>
                )}
                {phase === 'ended' && (
                  <p className="hint">
                    {count} {count === 1 ? t('clic confirmado') : t('clics confirmados')}
                  </p>
                )}
                {message && !(full && host && !managing) && <p role="status">{t(message)}</p>}
                {!room && (
                  <button className={phase === 'ended' ? 'primary wide' : 'end'} onClick={back}>
                    {phase === 'ended'
                      ? t('Volver al inicio')
                      : phase === 'opening'
                        ? t('Cancelar')
                        : t('Salir de la sala')}
                  </button>
                )}
              </>
            )}
            {error && page !== 'create' && <p role="alert">{t(error)}</p>}
          </main>
        )}
        {modal && (
          <Dialog title={t(modals[modal])} close={() => show(undefined)}>
            {modal === 'settings' ? (
              <Preferences {...preferences} />
            ) : modal === 'help' ? (
              <>
                <p>{t('Usa la chincheta para fijar el mando sobre las demás ventanas.')}</p>
                <ol>
                  <li>
                    {t('Quien presenta elige')} <strong>{t('Crear sala')}</strong>
                    {t(
                      ', selecciona el destino y comparte el código en privado. Los invitados necesitan la app de escritorio.',
                    )}
                  </li>
                  <li>
                    {t('Cada ponente abre el enlace o lo pega en')}{' '}
                    <strong>{t('Unirme a una sala')}</strong>{' '}
                    {t(
                      'y escribe su nombre. Comparen por voz el número individual antes de admitirlo.',
                    )}
                  </li>
                  <li>
                    {t('Pulsa')} <strong>{t('Iniciar presentación')}</strong>{' '}
                    {t(
                      'y mantén las diapositivas al frente. Cada invitado puede avanzar con su mando o la barra espaciadora.',
                    )}
                  </li>
                  <li>
                    {t(
                      'Pulsa el contador de ponentes para gestionar el acceso. Para cerrar la sala usa',
                    )}{' '}
                    {shortcut}X.
                  </li>
                </ol>
              </>
            ) : (
              <>
                <p>
                  {t(
                    'El anfitrión aprueba a cada persona y recibe sus clics por un canal cifrado. La sala dura hasta dos horas. El código sirve para todo el equipo.',
                  )}
                </p>
                <p>
                  {t(
                    'ShadowClick no transmite tu pantalla, audio ni posición del puntero. El servidor corre en tu equipo. Internet usa un túnel temporal de Cloudflare o localhost.run. En red local la invitación incluye la IP del anfitrión.',
                  )}
                </p>
                <p>
                  {t(
                    'Comparte solo la ventana de la presentación en tu videollamada. Así mantendrás en privado el código y la lista de ponentes.',
                  )}
                </p>
              </>
            )}
            <button className="primary wide" onClick={() => show(undefined)}>
              {t('Listo')}
            </button>
          </Dialog>
        )}
      </div>
    </LanguageContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
