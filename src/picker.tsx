import { useEffect, useState, useRef } from 'react'
import {
  Monitor,
  AppWindow,
  Globe,
  RefreshCw,
  ArrowRight,
  Check,
  ShieldCheck,
  MousePointer2,
  Presentation,
  Link,
  PanelsTopLeft,
  LockKeyhole,
} from 'lucide-react'
import { Wordmark } from './poster'
const desktop = window.desktop!
export function Permissions({ done }: { done: () => void }) {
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
      <h1>{help ? 'Renovar permisos' : 'Permisos del equipo'}</h1>
      <p>
        {help
          ? 'Tras actualizar, macOS puede guardar los permisos de una versión anterior.'
          : 'Para mostrar vistas previas y enviar clics a otras aplicaciones se necesitan estos permisos.'}
      </p>
      {(
        [
          ['screen', 'Grabación de pantalla', Monitor],
          ['accessibility', 'Accesibilidad', MousePointer2],
        ] as const
      ).map(([key, label, Icon]) => (
        <div className="permission" key={key}>
          <Icon />
          <div>
            <b>{label}</b>
            <p aria-live="polite" className={mac && state?.[key] && !failed ? 'granted' : ''}>
              {failed
                ? 'Error al comprobar'
                : state?.wayland
                  ? 'Requiere una sesión X11'
                  : !state
                    ? 'Comprobando…'
                    : !mac
                      ? 'Sin solicitud adicional'
                      : state[key]
                        ? 'Permitido'
                        : 'Sin acceso'}
            </p>
          </div>
          {mac && !state?.[key] ? (
            <button onClick={() => desktop.openSettings(key)}>Ajustes</button>
          ) : (
            state && !failed && !state.wayland && <Check />
          )}
        </div>
      ))}
      {help ? (
        <>
          <p>
            Primero reinicia la app. Si sigue sin acceso, quita ShadowClick con − en Ajustes. Usa +
            para añadirla desde Aplicaciones y activa el permiso.
          </p>
          <button
            className="primary wide"
            onClick={() => desktop.restart().catch(() => fail(true))}
          >
            Reiniciar ShadowClick
          </button>
          <button className="outline wide" onClick={() => showHelp(false)}>
            Volver
          </button>
        </>
      ) : (
        <>
          {missing && (
            <button className="accessHelp" onClick={() => showHelp(true)}>
              ¿Ya los activaste?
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
              Solicitar permisos
            </button>
          )}
          <button
            className={missing ? 'outline wide' : 'primary wide continueAccess'}
            onClick={done}
          >
            Continuar
          </button>
          <p className="hint">Para unirte o ensayar no necesitas permisos.</p>
        </>
      )}
    </main>
  )
}

const modes = [
  ['tab', 'Pestaña', Globe],
  ['app', 'Aplicación', AppWindow],
  ['desktop', 'Pantalla completa', Monitor],
] as const

export function Picker({
  busy,
  error,
  clear,
  create,
  access,
}: {
  busy: boolean
  error: string
  clear: () => void
  create: (target: Target, host: string, title: string) => void
  access: () => void
}) {
  const [scope, change] = useState<Scope>('tab')
  const [items, list] = useState<Destination[]>([])
  const [selected, choose] = useState('')
  const [url, edit] = useState('')
  const [ip, address] = useState('internet')
  const [lan, networks] = useState<string[]>([])

  const [pairing, pair] = useState(false)
  const [paired, copied] = useState(false)
  const [loading, wait] = useState(false)
  const [failure, fail] = useState('')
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
    desktop?.permissions().then((s) => {
      networks(s.addresses)
    })
  }, [])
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
    const timer = scope === 'tab' ? setInterval(read, 1000) : undefined
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [scope, generation])
  function select(id: string) {
    choose(id)
    if (id) pair(false)
    clear()
    fail('')
  }
  const target = items.find((i) => i.id === selected)

  const help =
    scope === 'app'
      ? 'Activa la ventana y deja el puntero sobre las diapositivas.'
      : scope === 'desktop'
        ? 'Deja el puntero sobre la presentación en la pantalla elegida.'
        : 'El clic llega al centro de la pestaña activa.'
  return (
    <div className="pickerBody">
      <div className="pickerTitle">
        <h1>¿Dónde recibir clics?</h1>
        <button
          className="round"
          disabled={busy}
          title="Actualizar"
          aria-label="Actualizar"
          onClick={() => {
            clear()
            refresh((n) => n + 1)
          }}
        >
          <RefreshCw />
        </button>
      </div>
      <p>Solo se envían clics. Las vistas previas son privadas.</p>
      <div className="modes">
        {modes.map(([id, label, Icon]) => (
          <button
            key={id}
            aria-label={label}
            disabled={busy}
            aria-pressed={scope === id}
            onClick={() => {
              if (scope !== id) {
                change(id)
                list([])
                select('')
                pair(false)
              }
            }}
          >
            <Icon />
            {id === 'desktop' ? <span aria-label={label}>Pantalla</span> : label}
          </button>
        ))}
      </div>
      <div inert={busy} className={'gallery ' + scope}>
        {scope === 'tab' && (
          <>
            <button
              aria-label="Presentación de práctica"
              className="source"
              aria-pressed={selected === 'practice'}
              onClick={() => select('practice')}
            >
              <div className="thumb">
                <Wordmark />
              </div>
              <span>
                <Presentation />
                Práctica
              </span>
            </button>
            <button
              className="source"
              aria-pressed={selected === 'url'}
              onClick={() => select('url')}
            >
              <div className="thumb">
                <Link />
              </div>
              <span>Enlace HTTPS</span>
            </button>
            <button
              className="source"
              aria-pressed={pairing}
              onClick={() => {
                pair(!pairing)
                select('')
              }}
            >
              <div className="thumb">
                <PanelsTopLeft />
              </div>
              <span>Chrome o Edge</span>
            </button>
          </>
        )}
        {items.map((item) => (
          <button
            key={item.id}
            aria-pressed={selected === item.id}
            className="source"
            title={item.otherSpace ? item.name + ' · Otro espacio' : item.name}
            onClick={() => {
              select(item.id)
              pair(false)
            }}
          >
            <div className="thumb">
              {item.image ? (
                <img className={item.iconOnly ? 'appIcon' : ''} src={item.image} alt="" />
              ) : (
                <Monitor />
              )}
              {item.otherSpace && <small className="spaceTag">Otro espacio</small>}
            </div>
            <span>{item.name}</span>
          </button>
        ))}
        {scope !== 'tab' && !items.length && (
          <div className="noSources">
            {loading ? (
              'Buscando…'
            ) : (
              <>
                <Monitor />
                <b>Sin vistas previas disponibles</b>
                <p>Abre el destino, revisa los permisos y pulsa Actualizar.</p>
                <button className="outline" onClick={access}>
                  Revisar permisos
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {scope === 'tab' && selected === 'url' && (
        <input
          type="url"
          autoFocus
          aria-label="Enlace de la presentación"
          placeholder="https://…"
          value={url}
          onChange={(e) => {
            edit(e.target.value)
            clear()
          }}
        />
      )}
      {scope === 'tab' && pairing ? (
        <div className="pair">
          <p>Carga la extensión y pega la clave en la pestaña.</p>
          <button onClick={() => desktop.extension()}>Ver extensión</button>
          <button
            onClick={async () => {
              try {
                await desktop.pair()
                copied(true)
              } catch {
                fail('No se pudo iniciar el enlace con el navegador.')
              }
            }}
          >
            {paired ? 'Clave copiada' : 'Copiar clave'}
          </button>
        </div>
      ) : (
        <p className="hint">{help}</p>
      )}
      <div className="network">
        <LockKeyhole />
        <b>Conexión</b>
        <select
          aria-label="Conexión"
          disabled={busy}
          value={ip}
          onChange={(e) => {
            address(e.target.value)
            clear()
          }}
        >
          <option value="internet">Internet · Automática</option>
          {lan.map((host) => (
            <option key={host} value={host}>
              Red local · {host}
            </option>
          ))}
          {!lan.length && <option value="127.0.0.1">Este equipo</option>}
        </select>
      </div>
      <p className="networkHint" aria-live="polite">
        {ip === 'internet'
          ? busy
            ? (backup ? 'Probando localhost.run' : 'Probando Cloudflare') + ' · ' + elapsed + ' s'
            : 'Cloudflare y, si falla, localhost.run · Cifrado'
          : 'Solo en tu red. Sin túnel externo.'}
      </p>
      <div className="pickerFooter">
        <div>
          {error || failure ? (
            <p role="alert">{error || failure}</p>
          ) : (
            <p>
              {target?.name ||
                (selected === 'practice'
                  ? 'Presentación de práctica'
                  : selected === 'url'
                    ? 'Pestaña de ShadowClick'
                    : 'Selecciona un destino')}
            </p>
          )}
        </div>
        <button
          className="primary"
          disabled={busy || !ip || (!target && !['practice', 'url'].includes(selected))}
          onClick={() =>
            create(
              { scope, id: target?.id, url, practice: selected === 'practice' },
              ip,
              target?.name || '',
            )
          }
        >
          {busy ? 'Conectando…' : 'Crear sala'}
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
