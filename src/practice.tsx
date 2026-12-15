import { useState } from 'react'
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
  const [index, next] = useState(0)
  const [title, hint, theme] = slides[index]
  return (
    <main data-finish={theme} onClick={() => next((index + 1) % slides.length)}>
      <span className="pageNumber">
        {index + 1} / {slides.length}
      </span>
      {index === 0 ? (
        <Wordmark />
      ) : (
        <>
          <Crest />
          <h1>{title}</h1>
        </>
      )}
      <p>{hint}</p>
    </main>
  )
}
createRoot(document.getElementById('practice')!).render(<Practice />)
