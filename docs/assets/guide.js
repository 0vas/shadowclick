const chapters = [...document.querySelectorAll('main section')]
const links = [...document.querySelectorAll('nav a')]
function highlight() {
  const current = chapters.filter((s) => s.getBoundingClientRect().top <= 130).pop() || chapters[0]
  for (const link of links) {
    if (link.hash.slice(1) === current.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
addEventListener('scroll', highlight, { passive: true })
highlight()
const localeLink = document.querySelector('a[hreflang]')
const base = localeLink.href
function keepSection() {
  localeLink.href = base + (chapters.some((s) => '#' + s.id === location.hash) ? location.hash : '')
}
addEventListener('hashchange', keepSection)
keepSection()
for (const step of document.querySelectorAll('.steps details')) {
  step.addEventListener('toggle', () => {
    if (step.open && step.getBoundingClientRect().top < 68) step.scrollIntoView({ block: 'start' })
  })
}
