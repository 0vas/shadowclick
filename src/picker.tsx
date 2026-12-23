import { useTranslation } from './i18n'
import { useEffect, useState, useRef } from 'react'
import {
  Monitor,
  AppWindow,
  RefreshCw,
  ArrowRight,
  Check,
  ShieldCheck,
  MousePointer2,
  Globe,
  Network,
} from 'lucide-react'
import { Choice } from './choice'

const desktop = window.desktop!
const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function Permissions({ done }: { done: () => void }) {
  const t = useTranslation()
  const [state, set] = useState<Access>()
  const [failed, fail] = useState(false)
  const mac = desktop.platform === 'darwin'
  const [help, showHelp] = useState(false)
  const [requesting, request] = useState(false)
  const revision = useRef(0)
  async function read(prompt: boolean) {
    const current = ++revision.current
    try {
      const value = await (prompt ? desktop.requestPermissions() : desktop.permissions())
      if (current !== revision.current) return
      set(value)
      fail(false)
      if (value.screen && value.accessibility) showHelp(false)
    } catch {
      if (current === revision.current) fail(true)
    }
  }
  useEffect(() => {
    const refresh = () => void read(false)
    refresh()
    window.addEventListener('focus', refresh)
    // System Settings can stay in front while the user changes either switch.
    const timer = mac ? window.setInterval(refresh, 1500) : undefined
    return () => {
      revision.current++
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [mac])
  const missing = mac && state && (!state.screen || !state.accessibility)
  return (
    <main className="access">
      <ShieldCheck className="badge" />
      <h1>{help ? t('Renovar permisos') : t('Permisos del equipo')}</h1>
      <p>
        {help
          ? t('Tras actualizar, macOS puede guardar los permisos de una versión anterior.')
          : t(
              'Para mostrar vistas previas y enviar clics a otras aplicaciones se necesitan estos permisos.',
            )}
      </p>
      {(
        [
          ['screen', t('Grabación de pantalla'), Monitor],
          ['accessibility', t('Accesibilidad'), MousePointer2],
        ] as const
      ).map(([key, label, Icon]) => (
        <div className="permission" key={key}>
          <Icon />
          <div>
            <b>{label}</b>
            <p aria-live="polite" className={mac && state?.[key] && !failed ? 'granted' : ''}>
              {failed
                ? t('Error al comprobar')
                : state?.wayland
                  ? t('Requiere una sesión X11')
                  : !state
                    ? t('Comprobando…')
                    : !mac
                      ? t('Sin solicitud adicional')
                      : state[key]
                        ? t('Permitido')
                        : t('Sin acceso')}
            </p>
          </div>
          {mac && !state?.[key] ? (
            <button onClick={() => desktop.openSettings(key)}>{t('Ajustes')}</button>
          ) : (
            state && !failed && !state.wayland && <Check />
          )}
        </div>
      ))}
      {help ? (
        <>
          <p>
            {t(
              'Primero reinicia la app. Si sigue sin acceso, quita ShadowClick con − en Ajustes. Usa + para añadirla desde Aplicaciones y activa el permiso.',
            )}
          </p>
          <button
            className="primary wide"
            onClick={() => desktop.restart().catch(() => fail(true))}
          >
            {t('Reiniciar ShadowClick')}
          </button>
          <button className="outline wide" onClick={() => showHelp(false)}>
            {t('Volver')}
          </button>
        </>
      ) : (
        <>
          {missing && (
            <button className="accessHelp" onClick={() => showHelp(true)}>
              {t('¿Ya los activaste?')}
            </button>
          )}
          {mac && (missing || failed) && (
            <button
              className="primary wide"
              disabled={requesting}
              onClick={async () => {
                request(true)
                await read(true)
                request(false)
              }}
            >
              {t('Solicitar permisos')}
            </button>
          )}
          <button
            className={missing ? 'outline wide' : 'primary wide continueAccess'}
            onClick={done}
          >
            {t('Continuar')}
          </button>
          <p className="hint">{t('Para unirte no necesitas permisos.')}</p>
        </>
      )}
    </main>
  )
}

const modes = [
  ['app', 'Aplicación', AppWindow],
  ['desktop', 'Pantalla completa', Monitor],
] as const

type FormState = { busy: boolean; error: string; clear: () => void }
export function RoomSetup({
  busy,
  error,
  clear,
  create,
}: FormState & {
  create: (host: string, password: string) => void
}) {
  const t = useTranslation()
  const [password, edit] = useState<string | null>(null)
  const [ip, address] = useState('internet')
  const [lan, networks] = useState<string[]>([])

  const [backup, usingBackup] = useState(false)
  useEffect(() => {
    if (!busy) {
      usingBackup(false)
      return
    }
    return desktop.onPacket((msg) => {
      if (msg.Type === 'progress' && msg.Data === 'localhost.run') usingBackup(true)
    })
  }, [busy])
  const [elapsed, seconds] = useState(0)
  useEffect(() => {
    seconds(0)
    if (!busy) return
    const interval = setInterval(() => seconds((n) => n + 1), 1000)
    return () => clearInterval(interval)
  }, [busy])
  useEffect(() => {
    desktop?.permissions().then((s) => {
      networks(s.addresses)
    })
  }, [])
  const protectedRoom = password !== null
  const tooShort = protectedRoom && Array.from(characters.segment(password.trim())).length < 4

  return (
    <div className="roomSetup">
      <div className="setupMark">
        <ShieldCheck />
      </div>
      <h1>{t('Crear sala')}</h1>
      <p>{t('Invita a tus ponentes y elige qué compartir desde la sala.')}</p>
      <div className="network">
        <Choice
          label={t('Conexión')}
          disabled={busy}
          value={ip}
          options={[
            { value: 'internet', text: t('Internet · Automática'), icon: Globe },
            ...lan.map((host) => ({
              value: host,
              text: t('Red local ·') + ' ' + host,
              icon: Network,
            })),
            ...(!lan.length ? [{ value: '127.0.0.1', text: t('Este equipo'), icon: Monitor }] : []),
          ]}
          onChange={(next) => {
            address(next)
            clear()
          }}
        />
      </div>
      <p className="networkHint" aria-live="polite">
        {ip === 'internet'
          ? busy
            ? (backup ? t('Probando localhost.run') : t('Probando Cloudflare')) +
              ' · ' +
              elapsed +
              ' s'
            : t('Cloudflare y, si falla, localhost.run · Cifrado')
          : t('Solo en tu red. Sin túnel externo.')}
      </p>
      <button
        type="button"
        className="passwordSwitch"
        role="switch"
        aria-checked={protectedRoom}
        disabled={busy}
        onClick={() => {
          edit(protectedRoom ? null : '')
          clear()
        }}
      >
        {t('Agregar contraseña')}
        <span aria-hidden="true" />
      </button>
      {protectedRoom && (
        <input
          className="roomPassword"
          aria-label={t('Contraseña')}
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={!!password && tooShort}
          aria-describedby="password-note"
          maxLength={128}
          disabled={busy}
          value={password}
          placeholder={t('Mínimo 4 caracteres')}
          onChange={(e) => {
            edit(e.target.value)
            clear()
          }}
        />
      )}
      <div className="setupNote" id="password-note">
        {error || (password && tooShort) ? (
          <p role="alert">{t(error || 'Usa al menos 4 caracteres.')}</p>
        ) : (
          <p>
            {t(
              protectedRoom
                ? 'Comparte la contraseña por separado.'
                : 'Tú decides a quién admitir.',
            )}
          </p>
        )}
      </div>
      <button
        className="primary wide"
        disabled={busy || !ip || tooShort}
        onClick={() => create(ip, password ?? '')}
      >
        {busy ? t('Conectando…') : t('Crear sala')}
        <ArrowRight />
      </button>
    </div>
  )
}

export function Picker({
  busy,
  error,
  clear,
  apply,
  access,
  initialScope,
}: FormState & {
  apply: (target: Target, title: string) => void
  access: () => void
  initialScope: Scope
}) {
  const t = useTranslation()
  const [scope, change] = useState<Scope>(initialScope)
  const [items, list] = useState<Destination[]>([])
  const [selected, choose] = useState('')
  const [loading, wait] = useState(false)
  const [failure, fail] = useState('')
  const [generation, refresh] = useState(0)
  useEffect(() => {
    if (desktop?.platform !== 'darwin' || scope !== 'app' || busy) return
    let timer: number | undefined
    const detach = desktop.onSpaceChanged(() => {
      clearTimeout(timer)
      timer = window.setTimeout(() => refresh((n) => n + 1), 400)
    })
    return () => {
      detach()
      clearTimeout(timer)
    }
  }, [scope, busy])
  useEffect(() => {
    if (!desktop) return
    let active = true
    const read = async () => {
      try {
        const result = await desktop.sources(scope)
        if (active) list(result)
      } catch {
        if (active) fail('No se pudieron leer las vistas previas. Revisa los permisos.')
      } finally {
        if (active) wait(false)
      }
    }
    wait(true)
    void read()
    return () => {
      active = false
    }
  }, [scope, generation])
  function select(id: string) {
    choose(id)
    clear()
    fail('')
  }
  const target = items.find((i) => i.id === selected)

  const help =
    scope === 'app'
      ? t('Activa la ventana y deja el puntero sobre las diapositivas.')
      : t('Deja el puntero sobre la presentación en la pantalla elegida.')
  return (
    <div className="pickerBody">
      <div className="pickerTitle">
        <h1>{t('¿Dónde recibir clics?')}</h1>
        <button
          className="round"
          disabled={busy}
          title={t('Actualizar')}
          aria-label={t('Actualizar')}
          onClick={() => {
            clear()
            refresh((n) => n + 1)
          }}
        >
          <RefreshCw />
        </button>
      </div>
      <p>{t('Clic y flecha izquierda. Vistas previas privadas.')}</p>
      <div className="modes">
        {modes.map(([id, label, Icon]) => (
          <button
            key={id}
            aria-label={t(label)}
            disabled={busy}
            aria-pressed={scope === id}
            onClick={() => {
              if (scope !== id) {
                change(id)
                list([])
                select('')
              }
            }}
          >
            <Icon />
            {id === 'desktop' ? <span aria-label={t(label)}>{t('Pantalla')}</span> : t(label)}
          </button>
        ))}
      </div>
      <div inert={busy} className={'gallery ' + scope}>
        {items.map((item) => (
          <button
            key={item.id}
            aria-pressed={selected === item.id}
            className="source"
            title={item.otherSpace ? item.name + ' · ' + t('Otro espacio') : item.name}
            onClick={() => {
              select(item.id)
            }}
          >
            <div className="thumb">
              {item.image ? (
                <img className={item.iconOnly ? 'appIcon' : ''} src={item.image} alt="" />
              ) : (
                <Monitor />
              )}
              {item.otherSpace && <small className="spaceTag">{t('Otro espacio')}</small>}
            </div>
            <span>{item.name}</span>
          </button>
        ))}
        {!items.length && (
          <div className="noSources">
            {loading ? (
              t('Buscando…')
            ) : (
              <>
                <Monitor />
                <b>{t('Sin vistas previas disponibles')}</b>
                <p>{t('Abre el destino, revisa los permisos y pulsa Actualizar.')}</p>
                <button className="outline" onClick={access}>
                  {t('Revisar permisos')}
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <p className="hint">{help}</p>
      <div className="pickerFooter">
        <div>
          {error || failure ? (
            <p role="alert">{t(error || failure)}</p>
          ) : (
            <p>{target?.name || t('Selecciona un destino')}</p>
          )}
        </div>
        <button
          className="primary"
          disabled={busy || loading || !target}
          onClick={() => target && apply({ scope, id: target.id }, target.name)}
        >
          {t('Compartir')}
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
