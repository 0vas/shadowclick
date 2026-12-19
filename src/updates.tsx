import { useState } from 'react'
import { useTranslation } from './i18n'

type Desktop = NonNullable<Window['desktop']>
export type UIInfo = Awaited<ReturnType<Desktop['uiReady']>>

export function Updates({ info, idle }: { info: UIInfo; idle: boolean }) {
  const t = useTranslation()
  const [result, setResult] = useState<Awaited<ReturnType<Desktop['checkUpdate']>>>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const ready = result?.state === 'ready'
  async function update() {
    setBusy(true)
    setError(false)
    try {
      if (ready) {
        if (await window.desktop!.applyUpdate()) return
        setResult(undefined)
        setError(true)
      } else setResult(await window.desktop!.checkUpdate())
    } catch {
      setError(true)
    }
    setBusy(false)
  }
  const message = !idle
    ? 'Vuelve al inicio para actualizar.'
    : error
      ? 'No se pudo actualizar. Inténtalo de nuevo.'
      : result?.state === 'current'
        ? 'Ya tienes la última versión.'
        : result?.state === 'native'
          ? 'Esta versión requiere un instalador nuevo.'
          : ready
            ? 'Se actualizará la interfaz sin cerrar la app.'
            : info.notice === 'installed'
              ? 'Actualización instalada.'
              : info.notice === 'failed'
                ? 'No se pudo aplicar la actualización.'
                : ''
  return (
    <div className="updates">
      <strong>ShadowClick {info.version}</strong>
      {idle && info.enabled && (
        <button className="outline" disabled={busy} onClick={update}>
          {busy
            ? t('Comprobando…')
            : ready
              ? t('Actualizar a ') + result.version
              : t('Buscar actualizaciones')}
        </button>
      )}
      {message && <span role="status">{t(message)}</span>}
    </div>
  )
}
