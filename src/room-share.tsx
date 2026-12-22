import { Mail, MessageCircle, Phone, Share, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from './i18n'
import './room-share.css'

type ShareProps = {
  share: (channel: 'whatsapp' | 'email') => void
}

function ShareDialog({ share, dismiss }: ShareProps & { dismiss: () => void }) {
  const t = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    return () => panel.close()
  }, [])
  const close = () => dialog.current?.close()
  function send(channel: 'whatsapp' | 'email') {
    close()
    share(channel)
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="shareRoom"
      aria-labelledby="shareTitle"
      onClose={dismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <section>
        <button className="close" aria-label={t('Cerrar')} onClick={close}>
          <X />
        </button>
        <h2 id="shareTitle">{t('Compartir sala')}</h2>
        <div className="shareChoices">
          <button
            className="whatsapp"
            aria-label={t('Compartir por WhatsApp')}
            onClick={() => send('whatsapp')}
          >
            <span>
              <MessageCircle />
              <Phone className="phoneGlyph" />
            </span>
            WhatsApp
          </button>
          <button
            className="email"
            aria-label={t('Compartir por correo')}
            onClick={() => send('email')}
          >
            <span>
              <Mail />
            </span>
            {t('Correo')}
          </button>
        </div>
      </section>
    </dialog>,
    document.body,
  )
}

export function RoomShare(props: ShareProps) {
  const [open, setOpen] = useState(false)
  const t = useTranslation()
  return (
    <>
      <button className="shareButton" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Share />
        {t('Compartir')}
      </button>
      {open && <ShareDialog {...props} dismiss={() => setOpen(false)} />}
    </>
  )
}
