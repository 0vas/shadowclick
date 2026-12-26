import { LanguageContext, translator, type Language } from './i18n'
import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Crest, Wordmark } from './poster'
import './style.css'

const slides = [
  ['ShadowClick', 'Envía un clic para avanzar', 'ember'],
  ['¡Primer clic!', 'Ahora puede probar otro ponente', 'mint'],
  ['Tu turno', 'Prueba la barra espaciadora en el mando', 'ice'],
  ['Fin del ensayo', 'Envía un clic para volver al inicio', 'iris'],
] as const

function Practice() {
  const [locale, choose] = useState<Language>(() => {
    if (typeof window.practice?.onAppearance === 'function') return 'en'
    const lang = new URLSearchParams(location.search).get('lang') || navigator.language
    return /^es(-|$)/i.test(lang) ? 'es' : 'en'
  })
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = locale === 'es' ? 'ShadowClick · Práctica' : 'ShadowClick · Practice'
  }, [locale])
  useEffect(
    () =>
      window.practice?.onAppearance?.((language, theme) => {
        choose(language)
        document.documentElement.dataset.theme = theme
      }),
    [],
  )
  const t = translator(locale)
  const [index, next] = useState(0)
  useEffect(() => {
    const navigate = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault()
        next((i) => (i + 1) % slides.length)
      }
      if (event.key === 'ArrowLeft') next((i) => (i + slides.length - 1) % slides.length)
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [])
  const [title, hint, theme] = slides[index]
  return (
    <main data-finish={theme} onClick={() => next((index + 1) % slides.length)}>
      <span className="pageNumber" aria-live="polite">
        {index + 1} / {slides.length}
      </span>
      {index === 0 ? (
        <LanguageContext.Provider value={locale}>
          <Wordmark />
        </LanguageContext.Provider>
      ) : (
        <>
          <Crest />
          <h1>{t(title)}</h1>
        </>
      )}
      <p>{t(hint)}</p>
    </main>
  )
}
createRoot(document.getElementById('practice')!).render(<Practice />)
