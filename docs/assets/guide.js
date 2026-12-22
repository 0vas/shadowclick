const $ = (s) => document.querySelector(s)
const all = (s) => [...document.querySelectorAll(s)]
const menu = $('#menu'),
  trigger = $('header nav button')
function showMenu(open) {
  menu.hidden = !open
  trigger.setAttribute('aria-expanded', String(open))
}
trigger.onclick = () => {
  showMenu(menu.hidden)
  if (!menu.hidden) menu.querySelector('a').focus({ preventScroll: true })
}
document.addEventListener('click', (e) => {
  if (!trigger.contains(e.target)) showMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) {
    showMenu(false)
    trigger.focus()
  }
})
document.addEventListener('focusin', (e) => {
  if (!menu.contains(e.target) && !trigger.contains(e.target)) showMenu(false)
})
const steps = all('.steps details')
const controls = all('.advance button')
const localeLink = $('a[hreflang]'),
  base = new URL(localeLink.href)
if (base.protocol === 'file:' && base.pathname.endsWith('/')) base.pathname += 'index.html'
const theme = $('#theme')
const themes = $('#themes')
const choices = all('#themes button')
function applyTheme(value) {
  document.documentElement.dataset.theme = value
  for (const choice of choices) {
    const checked = choice.value === value
    choice.setAttribute('aria-checked', String(checked))
    if (checked) theme.replaceChildren(choice.querySelector('svg').cloneNode(true))
  }
  try {
    localStorage.setItem('shadowclick-guide-theme', value)
  } catch {}
  // Offline files may each get a separate storage area.
  if (location.protocol === 'file:') {
    base.searchParams.set('theme', value)
    localeLink.href = base.href + location.hash
    if (location.search) history.replaceState(null, '', location.pathname + location.hash)
  }
}
function showThemes(open) {
  themes.hidden = !open
  theme.setAttribute('aria-expanded', String(open))
  if (open) themes.querySelector('[aria-checked="true"]').focus({ preventScroll: true })
}
theme.onclick = () => showThemes(themes.hidden)
theme.onkeydown = (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    showThemes(true)
  }
}
for (const choice of choices) {
  choice.onclick = () => {
    applyTheme(choice.value)
    showThemes(false)
    theme.focus()
  }
}
themes.onkeydown = (event) => {
  if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey)) {
    event.preventDefault()
    showThemes(false)
    theme.focus()
    return
  }
  const index = choices.indexOf(event.target)
  const count = choices.length
  const next = {
    Home: 0,
    End: count - 1,
    ArrowDown: (index + 1) % count,
    ArrowUp: (index + count - 1) % count,
  }[event.key]
  if (next !== undefined) {
    event.preventDefault()
    choices[next].focus()
  }
}
function dismissThemes(event) {
  if (!themes.hidden && !themes.contains(event.target) && !theme.contains(event.target))
    showThemes(false)
}
document.addEventListener('click', dismissThemes)
document.addEventListener('focusin', dismissThemes)
applyTheme(document.documentElement.dataset.theme)
function reflect() {
  const i = steps.findIndex((d) => d.open)
  controls[0].disabled = i < 1
  controls[1].disabled = i === steps.length - 1
  $('.advance output').textContent = String(i + 1).padStart(2, '0') + ' / 06'
}
function select(step, scroll) {
  for (const item of steps) item.open = item === step
  reflect()
  if (scroll) {
    const mobile = matchMedia('(max-width: 767px)').matches
    const target = mobile ? step : $('.steps')
    target.scrollIntoView({ block: mobile ? 'start' : 'center' })
  }
}
steps.forEach((d) => {
  d.querySelector('summary').addEventListener('click', (e) => {
    e.preventDefault()
    select(d, true)
    const id = d.querySelector('summary').id
    history.replaceState(null, '', '#' + id)
    localeLink.href = base + '#' + id
  })
})
controls.forEach(
  (b) =>
    (b.onclick = () => {
      const step = steps[steps.findIndex((d) => d.open) + Number(b.dataset.move)]
      select(step, true)
      const summary = step.querySelector('summary')
      history.replaceState(null, '', '#' + summary.id)
      localeLink.href = base + '#' + summary.id
      summary.focus({ preventScroll: true })
    }),
)
const route = () => {
  const id = location.hash.slice(1)
  const el = id && document.getElementById(id)
  localeLink.href = base + (el ? location.hash : '')
  if (el && el.matches('.steps summary')) select(el.parentElement, true)
  if (id === 'quickstart') select(steps[0], false)
}
addEventListener('hashchange', route)
route()
reflect()
const sections = all('main section[id], .downloads'),
  links = all('aside a')
function highlight() {
  const active = sections.filter((s) => s.getBoundingClientRect().top < 130).pop()
  links.forEach((link) => {
    if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
addEventListener('scroll', highlight, { passive: true })
highlight()

// One vector stage, with the lettering behind the portrait.
const poster = $('.poster'),
  camera = $('.camera'),
  lines = all('h1 text')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const pieces = [
  ['mask', 0.16, 0.46, 0.72, 0.72, 0],
  ['band', 0.22, 0.54, 0.12, 0.3, 1.25],
  ['shoulders', 0.3, 0.6, 0.25, 0.65, 0],
  ['medallion', 0.4, 0.7, 0.12, 0.1, 1.4],
  ['collar', 0.34, 0.74, 0.55, 0.01, 0],
].map(([name, ...params]) => [$('[data-piece=' + name + ']'), ...params])
const clamp = (x) => Math.max(0, Math.min(1, x))
const flakes = Array.from({ length: 38 }, () => Array.from({ length: 5 }, () => Math.random()))
const petal = new Path2D('M0 10 Q-15 -1 -4 -9 L0 -5 L4 -9 Q14 1 0 10')
let width,
  height,
  frame,
  visible = true,
  progress = 0
function resize() {
  width = poster.clientWidth
  height = poster.clientHeight
  const dpi = Math.min(2, devicePixelRatio)
  canvas.width = width * dpi
  canvas.height = height * dpi
  ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
}
function petals(now) {
  ctx.clearRect(0, 0, width, height)
  const time = now * 0.001
  flakes.slice(0, width < 700 ? 18 : 38).forEach(([a, b, c, d, e], i) => {
    const t = (b + time * (0.035 + 0.05 * d)) % 1
    ctx.save()
    ctx.translate(a * width + Math.sin(time * 0.65 + d * 8) * width * 0.035, t * (height + 60) - 30)
    ctx.rotate(time * (e - 0.5) * 3 + c * 6)
    const size = (0.26 + e * 0.95) * Math.min(1.3, Math.max(0.63, width / 1300))
    ctx.scale(size * (0.25 + 0.75 * Math.abs(Math.sin(time * 0.7 + c * 8))), size)
    ctx.fillStyle = ['#ca96ff', '#ffbadb', '#40117f', '#a270ed'][i % 4]
    ctx.fill(petal)
    ctx.restore()
  })
}
function draw(time) {
  const still = reduce.matches
  const target = clamp((scrollY / innerHeight - 0.06) / 0.62)
  progress = still ? 1 : progress + 0.2 * (target - progress)
  const zoom = still ? 0 : progress < 0.5 ? 4 * progress ** 3 : 1 - 4 * (1 - progress) ** 3
  camera.style.transform = 'translateY(' + -4 * zoom + '%) scale(' + (1 + 0.3 * zoom) + ')'
  for (const [piece, start, end, sx, sy, back] of pieces) {
    const u = clamp((progress - start) / (end - start))
    const ease = 1 + (back + 1) * (u - 1) ** 3 + back * (u - 1) ** 2
    piece.style.opacity = String(clamp(u / 0.07))
    piece.style.transform = 'scale(' + (sx + (1 - sx) * ease) + ',' + (sy + (1 - sy) * ease) + ')'
  }
  if (still || !visible || document.hidden) return
  petals(time)
  frame = requestAnimationFrame(draw)
}
function restart() {
  cancelAnimationFrame(frame)
  draw(performance.now())
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  restart()
}).observe(poster)
new ResizeObserver(resize).observe(poster)
document.addEventListener('visibilitychange', restart)
reduce.addEventListener('change', restart)
resize()
restart()
document.fonts.ready.then(() => {
  ctx.font = '400 200px Anton'
  const cap = ctx.measureText('H').actualBoundingBoxAscent || 175
  lines.forEach((l, i) => (l.style.fontSize = (200 * (i ? 224 : 220)) / cap + 'px'))
  if (reduce.matches || scrollY > 30) return
  function reveal(el, dy, duration, delay, fade = true) {
    el.animate(
      [
        { transform: 'translateY(' + dy + ')', opacity: fade ? 0 : 1 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      { duration, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' },
    )
  }
  lines.forEach((l, i) => reveal(l, '250px', 1100, 150 + i * 140, false))
  reveal($('.kana'), '16px', 740, 60)
  all('header nav,.poster .rail').forEach((el, i) => reveal(el, '0px', 700, 120 + i * 25))
  reveal($('.stage'), '6%', 1300, 0, false)
})
