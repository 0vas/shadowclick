import { roomProvider } from './invitation'
import { Updates, type UIInfo } from './updates'
import { Preferences, usePreferences } from './preferences'
import {
  ExternalLink,
  Settings,
  Minimize2,
  Maximize2,
  MonitorUp,
  Pencil,
  GripVertical,
} from 'lucide-react'
import { useTranslation, LanguageContext } from './i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CircleHelp,
  Copy,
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
  LockOpen,
  QrCode,
  Users,
} from 'lucide-react'
import { Dial } from './dial'
import { ScanRoom } from './room-qr/scan-room'
import { RoomShare } from './room-share'
import { clickCount } from './choreography'
import { Crest, Wordmark } from './poster'
import { JoinForm, GuestControl } from './guest'
import { Picker, Permissions, RoomSetup } from './picker'
import { Session, initial, cleanName, capacity, type Status } from './session'
import { createInvite, passwordKey, type Role } from './auth'
import './style.css'

const desktop = window.desktop
const mac = desktop?.platform === 'darwin'
const shortcut = mac ? '⌘ ⇧ ' : 'Ctrl + Shift + '
const scopes = [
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
  locked,
  close,
  children,
}: {
  title: string
  locked: boolean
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
      onCancel={(e) => (locked ? e.preventDefault() : close())}
      onClick={(e) => {
        if (!locked && e.target === ref.current) close()
      }}
    >
      <section>
        <button className="round close" disabled={locked} aria-label={t('Cerrar')} onClick={close}>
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
  async function share(channel: 'whatsapp' | 'email') {
    setShareHint('')
    try {
      if (channel === 'email') return await desktop!.shareEmail()
      const result = await desktop!.shareWhatsApp()
      if (result === 'web') setShareHint('Pega el enlace en WhatsApp Web.')
    } catch {
      setShareHint(
        channel === 'email'
          ? 'No se pudo abrir el correo. Copia el enlace.'
          : 'No se pudo abrir WhatsApp. Copia el enlace.',
      )
    }
  }
  const [page, go] = useState<Screen>('home')
  const [modal, show] = useState<Modal>()
  const [installing, setInstalling] = useState(false)
  const [ui, setUI] = useState<UIInfo>()
  useEffect(() => {
    void desktop?.uiReady?.().then((info) => {
      setUI(info)
      if (info?.notice) show('settings')
    })
  }, [])
  const [pinned, pin] = useState(false)
  const [choosing, choose] = useState(false)
  const [compact, setCompact] = useState(false)
  const [managing, manage] = useState(false)
  const [preview, demo] = useState(0)
  useEffect(() => {
    if (page !== 'home') demo(0)
  }, [page])
  const [siteError, setSiteError] = useState(false)
  const [name, setName] = useState('')
  const [scope, select] = useState<Scope>('app')
  const [destinationName, setDestination] = useState('')
  // Remember the introduction, never the OS grants. Keep both screens hidden during the check.
  const [access, ask] = useState<boolean | null>(desktop?.permissions ? null : false)
  useEffect(() => {
    if (!desktop?.permissions) return
    const key = 'shadowclick.permissionsSeen'
    try {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, '1')
        ask(true)
        return
      }
    } catch {
      // If storage is unavailable, rely on the live permission check.
    }
    void desktop.permissions().then(
      ({ screen, accessibility }) => ask(!screen || !accessibility),
      () => ask(true),
    )
  }, [])
  const [originalCode, codeSet] = useState('')
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [role, roleSet] = useState<Role>('host')
  const [copied, copySet] = useState(false)
  const [showCode, reveal] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [online, setOnline] = useState(false)
  const [status, update] = useState<Status>(initial)
  const code = status.invitation ?? originalCode
  const provider = roomProvider(code)
  const session = useRef<Session | null>(null)
  const operation = useRef(0)
  const selected = scopes.find((item) => item.value === scope)!
  const host = role === 'host'
  const { phase, count, message, ready } = status
  const active = phase === 'active'
  const paused = phase === 'paused'
  const canClick = active && !host && ready
  const full = active || paused
  const room = host && (phase === 'lobby' || full)
  const panel = room && (!full || managing)
  const canInvite = online && !status.locked && !status.reconnecting
  const invitation = canInvite && inviting && panel
  const picking = choosing && room
  const mini = compact && full && !managing && !picking
  useEffect(() => {
    if (!full) setCompact(false)
    if (!room) choose(false)
  }, [full, room])
  useEffect(() => {
    if (desktop?.compact) void desktop.compact(mini)
  }, [mini])
  const setup = panel || page === 'create' || page === 'join'
  const layout = access
    ? 'setup'
    : page === 'create' || picking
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
      desktop?.onStop((reason) => {
        const causes: Record<string, string> = {
          tunnel: 'Se perdió el túnel de Internet. Crea otra sala y comparte el nuevo enlace.',
          connection: 'Se perdió la conexión con la sala.',
          'lock-screen': 'La sesión terminó al bloquear el equipo.',
          suspend: 'La sesión terminó al entrar el equipo en reposo.',
          access: 'Revisa Accesibilidad y Grabación de pantalla.',
          manual: 'La sesión se cerró.',
        }
        session.current?.end(
          causes[reason || ''] ||
            'La sesión terminó. Comprueba la conexión o pide otra invitación.',
        )
      }),
    [],
  )
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        modal ||
        !canClick ||
        !['Space', 'ArrowLeft'].includes(e.code) ||
        e.shiftKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement).closest(
          'button:not(.clicker,.backThumb), input, select, textarea, a',
        )
      )
        return
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'ArrowLeft') session.current?.click(true)
      else document.querySelector<HTMLButtonElement>('.clicker:enabled')?.click()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [canClick, modal])

  useEffect(() => {
    if (!status.invitation) return
    copySet(false)
    setShareHint('')
  }, [status.invitation])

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
    choose(false)
    setDestination('')
    select('app')
    go('home')
  }

  function connect(role: Role, network: Connection, protection?: string) {
    fail('')
    roleSet(role)
    setInviting(role === 'host' && !!network.online)
    setOnline(Boolean(network.online))
    codeSet(network.invitation || network.key)
    update(initial)
    go('session')
    const client = new Session(
      role,
      network.key,
      update,
      cleanName(name),
      network,
      desktop,
      protection,
    )
    session.current = client
    client.open().catch(() => client.end('No pudimos iniciar el canal seguro.'))
  }

  function openPicker() {
    session.current?.pause()
    fail('')
    choose(true)
  }
  async function applyTarget(choice: Target, title: string) {
    if (!desktop || busy) return
    const id = ++operation.current
    wait(true)
    fail('')
    try {
      const error = await desktop.prepare(choice)
      if (id !== operation.current) return
      if (error) return fail(error)
      setInviting(false)
      select(choice.scope)
      setDestination(title || t(scopes.find((item) => item.value === choice.scope)!.name))
      choose(false)
    } catch {
      if (id === operation.current) fail('No se pudo activar el destino.')
    } finally {
      if (id === operation.current) wait(false)
    }
  }

  async function create(host: string, password: string) {
    if (!desktop) return fail('Abre la aplicación de escritorio para recibir clics.')
    const id = ++operation.current
    wait(true)
    fail('')
    try {
      const key = createInvite()
      const protection = password ? await passwordKey(password, key) : undefined
      if (id !== operation.current) return
      const network = await desktop.openRoom(host, key)
      if (id !== operation.current) return
      setDestination('')
      select('app')
      connect('host', network, protection)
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

  const targetLabel = destinationName || t(selected.name)
  const targetAction = t(destinationName ? 'Cambiar destino' : 'Elegir destino')
  const destinationButton = (
    <button
      className="destination"
      disabled={status.busy || status.reconnecting}
      onClick={openPicker}
      aria-label={targetAction}
      title={destinationName || targetAction}
    >
      {destinationName ? <selected.icon /> : <MonitorUp />}
      <span>{destinationName || targetAction}</span>
      {destinationName ? <Pencil /> : <ArrowRight />}
    </button>
  )
  const toolbar = picking || page === 'create' || page === 'join' || (managing && full)
  const people = pending
    ? pending + t(' en espera')
    : admitted + 1 + '/' + capacity + t(' ponentes')
  return (
    <LanguageContext.Provider value={locale}>
      <div className={'shell ' + layout + (desktop ? ' native' : '') + (mini ? ' compact' : '')}>
        <header>
          {mini && <GripVertical className="dragGrip" aria-hidden="true" />}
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
            {desktop?.compact && full && !managing && !picking && (
              <button
                className="miniToggle"
                aria-label={t(mini ? 'Expandir mando' : 'Modo compacto')}
                title={t(mini ? 'Expandir mando' : 'Modo compacto')}
                onClick={(e) => {
                  e.currentTarget.blur()
                  setCompact(!mini)
                }}
              >
                {mini ? <Maximize2 /> : <Minimize2 />}
              </button>
            )}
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
        {access === null ? null : access ? (
          <Permissions done={() => ask(false)} />
        ) : page === 'home' ? (
          <main className="homePage">
            <h1 aria-label="ShadowClick">
              <button
                className="illustration"
                aria-label={t('Probar botón')}
                title={t('Animar al ninja')}
                onKeyDown={(event) => {
                  if (event.repeat && (event.key === 'Enter' || event.key === ' '))
                    event.preventDefault()
                }}
                onClick={() => {
                  setSiteError(false)
                  demo((n) => Math.min(clickCount, n + 1))
                }}
              >
                <Wordmark pulse={preview} finish={demo} />
              </button>
            </h1>
            <p className="tagline" aria-live="polite">
              {siteError
                ? t('No se pudo abrir el navegador.')
                : preview
                  ? t('Clic de prueba · ') + preview + '/' + clickCount
                  : t('Mando para presentaciones')}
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
            <footer className="homeFooter">
              <button className="privacy" onClick={() => show('privacy')}>
                <LockKeyhole />
                {t('Cifrado de extremo a extremo')}
              </button>
              <button
                className="website"
                onClick={async () => {
                  setSiteError(false)
                  try {
                    await desktop!.openWebsite()
                  } catch {
                    setSiteError(true)
                  }
                }}
              >
                {t('Sitio web')}
                <ExternalLink />
              </button>
            </footer>
          </main>
        ) : (
          <main
            className={
              page === 'create' || picking
                ? 'pickerPage'
                : panel
                  ? invitation
                    ? 'room welcoming'
                    : 'room'
                  : full
                    ? 'remote'
                    : page === 'session'
                      ? 'state'
                      : 'flow'
            }
          >
            {toolbar && (
              <button
                className="back"
                disabled={picking && busy}
                onClick={
                  picking
                    ? () => {
                        choose(false)
                        fail('')
                      }
                    : full
                      ? () => manage(false)
                      : back
                }
              >
                <ArrowLeft />
                {picking
                  ? t('Cancelar')
                  : full
                    ? t('Volver al mando')
                    : busy
                      ? t('Cancelar')
                      : t('Inicio')}
              </button>
            )}
            {page === 'create' && (
              <RoomSetup busy={busy} error={error} clear={() => fail('')} create={create} />
            )}
            {picking && (
              <Picker
                busy={busy}
                error={error}
                clear={() => fail('')}
                apply={applyTarget}
                initialScope={scope}
                access={() => ask(true)}
              />
            )}
            {page === 'join' && (
              <>
                <JoinForm {...{ name, setName, code, codeSet, fail, join }} />
              </>
            )}
            {page === 'session' && !picking && (
              <>
                {phase === 'opening' && (
                  <>
                    <LoaderCircle className="spin" />
                    <h1>{t('Conectando…')}</h1>
                  </>
                )}
                {full && host && !managing && (
                  <>
                    <div
                      className="signal"
                      title={message ? t(message) : undefined}
                      role="status"
                      aria-live="polite"
                    >
                      <i className={paused ? 'idle' : ''} />
                      <b>{active ? t('En vivo') : t('En pausa')}</b>
                      <span>·</span>
                      {count} {count === 1 ? t('clic') : t('clics')}
                      {status.lastSender && (
                        <span
                          className="sender"
                          title={t('Último clic') + ' · ' + status.lastSender}
                        >
                          <bdi>{status.lastSender}</bdi>
                        </span>
                      )}
                    </div>
                    <Dial
                      label={active ? t('Pausar clics') : t('Reanudar clics')}
                      action={() => (active ? session.current?.pause() : session.current?.start())}
                      disabled={!admitted || status.busy}
                      mode={active ? 'pause' : 'resume'}
                    />
                    {message ? (
                      <p role="status">{t(message)}</p>
                    ) : active ? (
                      <p className="shortcut">
                        {t('Deja la presentación al frente y el puntero sobre la diapositiva.')}
                      </p>
                    ) : null}
                    <div className="remoteTools">
                      <button
                        className="outline"
                        aria-label={targetAction}
                        title={targetAction + ' · ' + targetLabel}
                        disabled={status.busy}
                        onClick={openPicker}
                      >
                        <MonitorUp />
                        {targetAction}
                      </button>
                      <button
                        aria-label={t('Gestionar ponentes')}
                        className={'outline' + (pending ? ' attention' : '')}
                        onClick={() => manage(true)}
                      >
                        <Users />
                        {people}
                      </button>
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
                          {full && !invitation ? t('Ponentes') : t('Tu sala')}
                          <Crest />
                        </h1>
                      </div>
                      {canInvite && (
                        <button
                          className={
                            'outline switchPanel' + (pending && invitation ? ' attention' : '')
                          }
                          aria-label={
                            invitation ? t('Gestionar ponentes') : t('Mostrar invitación')
                          }
                          title={invitation ? t('Gestionar ponentes') : t('Mostrar invitación')}
                          onClick={() => setInviting(!inviting)}
                        >
                          {invitation ? (
                            <>
                              <Users />
                              {pending ? people : admitted + 1 + '/' + capacity}
                            </>
                          ) : (
                            <>
                              <QrCode />
                              {t('Invitar')}
                            </>
                          )}
                        </button>
                      )}
                      <button
                        className="outline lock"
                        aria-label={status.locked ? t('Abrir admisión') : t('Bloquear acceso')}
                        title={status.locked ? t('Abrir admisión') : t('Bloquear acceso')}
                        onClick={() => {
                          reveal(false)
                          setInviting(status.locked)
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
                            {!invitation && t('Bloquear')}
                          </>
                        )}
                      </button>
                    </div>
                    {invitation ? <ScanRoom invitation={code} /> : destinationButton}
                    {status.reconnecting && <p role="status">{t('Reconectando la sala…')}</p>}
                    {!status.locked && !status.reconnecting && (
                      <>
                        <div className="invite">
                          {status.invitation && (
                            <strong className="renewed" role="status">
                              {t('Enlace nuevo')}
                            </strong>
                          )}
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
                          <RoomShare share={share} />
                          <button
                            className="copy"
                            title={copied ? t('Copiado') : t('Copiar código')}
                            aria-label={copied ? t('Copiado') : t('Copiar código')}
                            onClick={copy}
                          >
                            {copied ? <Check /> : <Copy />}
                          </button>
                        </div>
                        {(!invitation || shareHint) && (
                          <p className="serverHint" aria-live="polite">
                            {shareHint
                              ? t(shareHint)
                              : provider === 'localhost.run'
                                ? 'Internet · localhost.run'
                                : provider === 'Cloudflare'
                                  ? t('Internet · Enlace privado')
                                  : t('Red local · Solo en la misma red')}
                          </p>
                        )}
                      </>
                    )}
                    {invitation ? (
                      <div className="inviteFooter">
                        {destinationButton}
                        {full ? (
                          <button className="end" onClick={() => setInviting(false)}>
                            {t('Ponentes')}
                          </button>
                        ) : (
                          <button className="end" onClick={back}>
                            {t('Cerrar sala')}
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="rosterTitle">
                          <span>
                            <Users />
                            {t('Ponentes ·')} {admitted + 1}/{capacity}
                          </span>
                          <span>{pending ? pending + t(' en espera') : count + t(' clics')}</span>
                        </div>
                        {pending > 0 && (
                          <p className="hint">{t('Comparen los números por voz.')}</p>
                        )}
                        <div className="roster">
                          {status.reconnecting ? null : status.members.length === 0 ? (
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
                            disabled={!destinationName || (!active && !admitted) || status.busy}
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
                  </>
                )}
                {!host && (
                  <GuestControl
                    effect={preferences.effect}
                    status={status}
                    unlock={(value) => void session.current?.unlock(value)}
                    click={(back) => session.current?.click(back)}
                  />
                )}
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
            {error && !picking && page !== 'create' && <p role="alert">{t(error)}</p>}
          </main>
        )}
        {modal && (
          <Dialog locked={installing} title={t(modals[modal])} close={() => show(undefined)}>
            {modal === 'settings' ? (
              <>
                <Preferences {...preferences} />
                {ui && (
                  <Updates
                    info={ui}
                    onInstalling={setInstalling}
                    idle={page === 'home' && !busy && !session.current}
                  />
                )}
              </>
            ) : modal === 'help' ? (
              <>
                <p>{t('Usa la chincheta para fijar el mando sobre las demás ventanas.')}</p>
                <ol>
                  <li>
                    {t('Quien presenta elige')} <strong>{t('Crear sala')}</strong>
                    {t(
                      ', comparte el enlace en privado y pulsa Elegir destino. Cambiar destino pausa los clics hasta que reanudes.',
                    )}
                  </li>
                  <li>
                    {t(
                      'En Internet, toca la shuriken de tu sala para mostrar el QR. En Compartir puedes elegir WhatsApp o correo.',
                    )}{' '}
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
            {!installing && (
              <button className="primary wide" onClick={() => show(undefined)}>
                {t('Listo')}
              </button>
            )}
          </Dialog>
        )}
      </div>
    </LanguageContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
