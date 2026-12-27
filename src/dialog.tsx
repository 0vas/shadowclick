import { useRef, useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from './i18n'

export function Dialog({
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
