import { useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { useTranslation } from './i18n'

type Desktop = NonNullable<Window['desktop']>
export type UIInfo = Awaited<ReturnType<Desktop['uiReady']>>

export function Updates({
  info,
  idle,
  onInstalling,
}: {
  info: UIInfo
  idle: boolean
  onInstalling: (active: boolean) => void
}) {
  const t = useTranslation()
  const [result, setResult] = useState<Awaited<ReturnType<Desktop['checkUpdate']>>>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [progress, setProgress] = useState(0)
  const ready = result?.state === 'ready'
  const full = result?.state === 'installer'
  const manual = result?.state === 'native'
  useEffect(() => {
    if (busy && full)
      return () => {
        void window.desktop?.cancelUpdate()
      }
  }, [busy, full])
  async function update() {
    if (busy || !idle) return
    setBusy(true)
    setError(false)
    const desktop = window.desktop!
    let unsubscribe: (() => void) | undefined
    try {
      if (full && result.version) {
        setProgress(0)
        onInstalling(true)
        unsubscribe = desktop.onUpdateProgress(setProgress)
        if (!(await desktop.installUpdate(result.version))) setError(true)
      } else if (manual) {
        await desktop.openWebsite()
      } else if (ready) {
        if (await desktop.applyUpdate()) return
        setResult(undefined)
        setError(true)
      } else setResult(await desktop.checkUpdate())
    } catch {
      setError(true)
    } finally {
      unsubscribe?.()
      if (full) onInstalling(false)
      setBusy(false)
    }
  }
  function label() {
    if (busy && full)
      return progress === 100 ? t('Reiniciando…') : t('Descargando…') + ' ' + progress + '%'
    if (busy) return t('Comprobando…')
    if (full) return t('Actualizar y reiniciar') + ' · ' + result.version
    if (ready) return t('Actualizar a ') + result.version
    if (manual) return t('Abrir descargas')
    return t('Buscar actualizaciones')
  }
  function status() {
    if (!idle) return 'Vuelve al inicio para actualizar.'
    if (error) return 'No se pudo actualizar. Inténtalo de nuevo.'
    if (result?.state === 'current') return 'Ya tienes la última versión.'
    if (manual) return 'Esta versión requiere un instalador nuevo.'
    if (full) return 'ShadowClick se abrirá de nuevo al terminar.'
    if (ready) return 'Se actualizará la interfaz sin cerrar la app.'
    if (info.notice === 'installed') return 'Actualización instalada.'
    if (info.notice === 'failed') return 'No se pudo aplicar la actualización.'
    return ''
  }
  const message = status()
  return (
    <div className="updates">
      <strong>ShadowClick {info.version}</strong>
      {idle && info.enabled && (
        <button className={full ? 'primary' : 'outline'} disabled={busy} onClick={update}>
          {full && (busy ? <RefreshCw size={14} /> : <Download size={14} />)}
          {label()}
        </button>
      )}
      {busy && full && <progress aria-label={t('Descargando…')} value={progress} max={100} />}
      {message && <span role="status">{t(message)}</span>}
      {busy && full && progress < 100 && (
        <button className="outline" onClick={() => void window.desktop!.cancelUpdate()}>
          {t('Cancelar descarga')}
        </button>
      )}
    </div>
  )
}
