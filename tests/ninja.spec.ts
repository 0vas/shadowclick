import { test, expect, _electron as electron } from '@playwright/test'

const open = (lang: string) =>
  electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=' + lang],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })

test('cada clic avanza un movimiento y el quinto devuelve el retrato', async () => {
  const app = await open('es')
  try {
    const p = await app.firstWindow()
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.getByRole('button', { name: 'Continuar' }).click()
    const play = p.locator('.illustration')
    const action = p.getByRole('button', { name: 'Crear sala' })
    const bounds = await action.boundingBox()
    // Each star leaves the frame independently. Track releases, not a single frame.
    const stars = await p.evaluateHandle(() => {
      const seen = new Set<Element>()
      let faceOn = false,
        drift = false,
        largest = 0
      const kunai = new Map<Element, DOMMatrix>()
      const enlargedKunai = new Set<Element>()
      let offAxis = false
      const directions = new Map<Element, number>()
      const shortening = new Set<Element>()
      const lengths = new Map<Element, number>()
      const observer = new MutationObserver(() => {
        document.querySelectorAll<SVGGElement>('.kunai').forEach((el) => {
          const m = el.getScreenCTM()!
          const origin = kunai.get(el)
          if (!origin) kunai.set(el, m)
          else {
            // A camera-axis throw grows in place from the release point.
            if (Math.hypot(m.e - origin.e, m.f - origin.f) > 0.5) offAxis = true
            if (Math.hypot(m.a, m.b) > Math.hypot(origin.a, origin.b) * 3) enlargedKunai.add(el)
          }
          // Measure the projected ring relative to the point, independently
          // of the orientation of the two blades.
          const ring = el.querySelector('ellipse')!.getBoundingClientRect()
          const dx = ring.x + ring.width / 2 - m.e,
            dy = ring.y + ring.height / 2 - m.f
          directions.set(el, Math.atan2(dy, dx))
          const length = Math.hypot(dx, dy) / Math.hypot(m.a, m.b)
          if (!origin) lengths.set(el, length)
          else if (length < lengths.get(el)! * 0.78) shortening.add(el)
        })
        document.querySelectorAll<SVGGElement>('.shuriken').forEach((el) => {
          const box = el.getBoundingClientRect()
          const frame = el.ownerSVGElement!.getBoundingClientRect()
          if (box.width > 0) {
            // The blade is seen from its thin edge throughout the approach.
            if (box.height / box.width > 0.42) faceOn = true
            if (Math.abs(box.x + box.width / 2 - frame.x - frame.width / 2) > frame.width * 0.16)
              drift = true
            largest = Math.max(largest, box.width / frame.width)
          }
          seen.add(el)
        })
      })
      observer.observe(document.querySelector('.wordmark')!, {
        attributes: true,
        childList: true,
        subtree: true,
      })
      return {
        seen,
        kunai,
        observer,
        check: () => ({
          faceOn,
          drift,
          distinct:
            Math.abs(Math.sin([...directions.values()][0] - [...directions.values()][1])) > 0.45,
          // The right grip should recede above the tip, away from the scarf.
          rightGripRaised: [...directions.values()].some(
            (angle) => angle > -Math.PI / 2 && angle < -Math.PI / 6,
          ),
          foreshortened: shortening.size,
          offAxis,
          approaching: enlargedKunai.size,
          enlarged: largest > 0.65,
        }),
      }
    })
    const scene = p.locator('.ninjaScene')
    const still = (n: number) => p.locator(`.ninjaScene[data-rest="${n}"]`)
    for (const n of [1, 2, 3, 4]) {
      await play.click()
      await expect(p.locator('.tagline')).toContainText(n + '/5')
      await expect(scene.locator('.headShake')).toBeVisible()
      await expect(still(n)).toBeVisible()
      await expect(scene.locator('.closeUp, .shuriken, .cutTrail, .scarf')).toHaveCount(0)
      expect(await stars.evaluate(({ seen }) => seen.size)).toBe(0)
      expect(await action.boundingBox()).toEqual(bounds)
    }
    await play.press('Space')
    await expect(scene.locator('.shuriken').first()).toBeVisible()
    await expect(scene.locator('.kunai').first()).toBeVisible()
    await expect(scene.locator('.cutTrail').first()).toBeVisible({ timeout: 6500 })
    expect(
      await stars.evaluate(({ seen, kunai, observer, check }) => {
        observer.disconnect()
        return [seen.size, kunai.size, check()]
      }),
    ).toEqual([
      3,
      2,
      {
        faceOn: false,
        drift: false,
        distinct: true,
        rightGripRaised: true,
        foreshortened: 2,
        offAxis: false,
        approaching: 2,
        enlarged: true,
      },
    ])
    await expect(scene.locator('.closeUp')).toBeVisible()
    await expect(scene).toHaveCount(0)
    await expect(p.getByText('Mando para presentaciones')).toBeVisible()
    expect(await action.boundingBox()).toEqual(bounds)
    await play.press('Enter')
    await expect(scene).toBeVisible()
    await action.click()
    await expect(scene).toHaveCount(0)
    await p.getByRole('button', { name: 'Inicio' }).click()
    await expect(scene).toHaveCount(0)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    for (let n = 1; n <= 5; n++) {
      await play.click()
      await expect(p.locator('.tagline')).toContainText(n + '/5')
      await expect(scene).toHaveCount(0)
    }
    await expect(p.getByText('Mando para presentaciones')).toBeVisible()
  } finally {
    await app.close()
  }
})

test('cinco clics rápidos se reproducen en orden sin saltos ni reinicios', async () => {
  const app = await open('en')
  try {
    const p = await app.firstWindow()
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.getByRole('button', { name: 'Continue' }).click()
    const play = p.locator('.illustration')
    await play.click({ clickCount: 5 })
    await expect(p.locator('.tagline')).toContainText('5/5')
    await expect(p.locator('.shuriken').first()).toBeVisible({ timeout: 6500 })
    await play.click()
    await expect(p.locator('.cutTrail').first()).toBeVisible({ timeout: 6500 })
    await expect(p.locator('.closeUp')).toBeVisible()
    await expect(p.locator('.ninjaScene')).toHaveCount(0)
    await play.click()
    await expect(p.locator('.tagline')).toContainText('1/5')
  } finally {
    await app.close()
  }
})
for (const lang of ['en', 'es'])
  test('official website in ' + lang + ' without navigating away', async () => {
    const app = await open(lang)
    try {
      const p = await app.firstWindow()
      await app.evaluate(({ shell }) => {
        shell.openExternal = async (url) => {
          ;(globalThis as any).opened = url
        }
      })
      const es = lang === 'es'
      await p.getByRole('button', { name: es ? 'Continuar' : 'Continue' }).click()
      const link = p.locator('footer').getByRole('button', { name: es ? 'Sitio web' : 'Website' })
      await expect(link).toBeVisible({ timeout: 1000 })
      await link.click()
      await expect
        .poll(() => app.evaluate(() => (globalThis as any).opened))
        .toBe('https://0vas.github.io/shadowclick/docs/' + (es ? 'es/' : ''))
      expect(
        await p.evaluate(() => [
          innerWidth,
          innerHeight,
          document.querySelector('main')!.scrollHeight -
            document.querySelector('main')!.clientHeight,
        ]),
      ).toEqual([328, 464, 0])
      await expect(p.locator('.illustration')).toBeVisible()
    } finally {
      await app.close()
    }
  })
