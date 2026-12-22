import * as T from 'three'
import { shuriken, seal } from './shuriken'

function randomSource(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

const ease = (v: number, a: number, b: number) => T.MathUtils.smoothstep(v, a, b)
const side = 7
// A chamfer and four vertical faces per tile. No hidden bottom faces.
function tileShape() {
  const points: number[] = []
  const ring = (w: number, y: number) => [
    [-w, y, -w],
    [-w, y, w],
    [w, y, w],
    [w, y, -w],
  ]
  const top = ring(0.44, 0),
    edge = ring(0.49, -0.05),
    base = ring(0.49, -1)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    for (const [upper, lower] of [
      [top, edge],
      [edge, base],
    ]) {
      points.push(...upper[i], ...lower[i], ...upper[j], ...lower[j], ...upper[j], ...lower[i])
    }
  }
  points.push(...top[0], ...top[1], ...top[2], ...top[0], ...top[2], ...top[3])
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.computeVertexNormals()
  return geometry
}

function platform(matrix: boolean[][]) {
  const n = matrix.length
  const step = side / n
  const tiles = new T.InstancedMesh(tileShape(), new T.MeshLambertMaterial(), n * n)
  tiles.receiveShadow = true
  const pen = new T.Object3D()
  const tint = new T.Color()
  const slate = new T.Color('#472d73')
  const ivory = new T.Color('#fffaf0')
  const violet = new T.Color('#713bc6')
  const random = randomSource(2026)
  const blocks = matrix.flatMap((row, r) =>
    row.map((ink, c) => {
      const x = (c + 0.5 - n / 2) * step,
        z = (r + 0.5 - n / 2) * step
      const wave = 0.4 + Math.hypot(x, z) * 0.076 + random() * 0.052
      return { ink, x, z, wave, shade: random() * 0.28 + 0.8 }
    }),
  )
  function setProgress(progress: number) {
    blocks.forEach(({ ink, x, z, wave, shade }, i) => {
      const rise = ink ? ease(progress, wave, wave + 0.155) : 0
      const height = step * (1.16 + rise + Math.sin(rise * Math.PI) * 1.55)
      pen.position.set(x, height - step * 1.16, z)
      pen.scale.set(step, height, step)
      pen.updateMatrix()
      tiles.setMatrixAt(i, pen.matrix)
      tiles.setColorAt(
        i,
        tint
          .copy(slate)
          .lerp(ivory, ease(progress, 0.1, 0.55))
          .lerp(violet, Math.min(1, rise * 2.6))
          .multiplyScalar(shade),
      )
    })
    tiles.instanceMatrix.needsUpdate = true
    tiles.instanceColor!.needsUpdate = true
  }
  return { tiles, setProgress }
}

function fallingPetals() {
  const random = randomSource(54)
  const shape = new T.Shape()
  shape.moveTo(0, -1)
  shape.bezierCurveTo(-1, -0.23, -0.71, 0.7, -0.24, 1)
  shape.lineTo(0, 0.69)
  shape.lineTo(0.24, 1)
  shape.bezierCurveTo(0.71, 0.7, 1, -0.23, 0, -1)
  const petals = new T.InstancedMesh(
    new T.ShapeGeometry(shape, 4),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    255,
  )
  petals.frustumCulled = false
  const pen = new T.Object3D()
  const specs = Array.from({ length: petals.count }, (_, i) => {
    petals.setColorAt(i, new T.Color(0xffffff).multiplyScalar(0.68 + random() * 0.74))
    return {
      x: random() * 6.6 - 3.3,
      z: random() * 6.6 - 3.3,
      speed: 0.08 + random() * 0.14,
      phase: random(),
      size: 0.035 + random() * 0.042,
    }
  })
  function move(time: number, p: number) {
    petals.visible = p < 0.94
    const wind = 0.65
    const burst = Math.sin(ease(p, 0, 0.94) * Math.PI)
    petals.material.color.set(0xb286ff)
    specs.forEach(({ x, z, speed, phase, size }, i) => {
      const angle = phase * Math.PI * 2
      let scale = size
      if (i < 32) {
        pen.position.set(x, 0.021, z)
        pen.rotation.set(-Math.PI / 2, 0, angle)
        scale *= 1 - ease(p, 0.04, 0.44)
      } else {
        const drift = time * speed + phase
        const scatter = i >= 58
        const radius = burst * (1 + speed * 6)
        if (scatter) {
          pen.position.set(
            x + radius * Math.cos(angle),
            4.35 + z * 0.39 + radius * 1.5 - 3 * p,
            z + radius * Math.sin(angle),
          )
          scale *= burst
        } else {
          pen.position.set(
            x * 0.89 + Math.sin(angle + time * 1.14) * wind * 0.44,
            7 * (1 - (drift % 1)),
            z * 0.86 + 0.52 * Math.cos(angle + time * 0.93),
          )
          scale *= 1 - ease(p, 0.44, 0.92)
        }
        pen.rotation.set(time * 2.5 + angle, time * 1.8 + angle * 3, angle + time * 1.2)
      }
      pen.scale.setScalar(scale)
      pen.updateMatrix()
      petals.setMatrixAt(i, pen.matrix)
    })
    petals.instanceMatrix.needsUpdate = true
  }
  return { petals, move }
}

export function mount(
  canvas: HTMLCanvasElement,
  matrix: boolean[][],
  initial: boolean,
  signal: AbortSignal,
  revealed: (active: boolean) => void,
) {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 65)
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const light = new T.DirectionalLight(0xfff7f4, 1.85)
  light.position.set(8, 13, 3)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 32 })
  light.shadow.normalBias = 0.016
  light.shadow.bias = -0.00035
  const ground = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.ShadowMaterial({ color: 0x3a1c68, opacity: 0.1 }),
  )
  ground.receiveShadow = true
  ground.rotation.x = -Math.PI / 2
  ground.position.y = (-side / matrix.length) * 1.16
  const blade = shuriken()
  const pivot = new T.Group()
  pivot.add(blade)
  const dial = seal()
  const { tiles, setProgress } = platform(matrix)
  const { petals, move } = fallingPetals()
  scene.add(
    pivot,
    dial.group,
    tiles,
    petals,
    ground,
    light,
    new T.HemisphereLight(0xfffafa, 0xfff2ea, 2.03),
  )
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let showing = initial,
    time = 0,
    frame = 0,
    last = 0,
    progress = initial ? 1 : 0,
    previous = -1
  function render(now: number) {
    if (signal.aborted) return
    const dt = Math.min(0.18, Math.max(0, (now - last) / 1000))
    // Keep the idle rotation inexpensive. Use every frame for the camera move.
    if (!showing && progress === 0 && dt > 0 && dt < 0.03) {
      frame = requestAnimationFrame(render)
      return
    }
    last = now
    const end = showing ? 1 : 0
    if (motion.matches) {
      progress = end
      time = 0
    } else {
      time += dt
      progress = T.MathUtils.clamp(progress + ((showing ? 1 : -1) * dt) / 1.52, 0, 1)
    }
    const swing = ease(progress, 0.07, 0.91)
    const zoom = ease(progress, 0.16, 1)
    if (progress !== previous) {
      // Move the orthographic camera from the diagonal to exactly overhead.
      const angle = ((1 - swing) * Math.PI) / 4
      const elevation = T.MathUtils.lerp(0.625, Math.PI / 2, swing)
      camera.rotation.set(-elevation, angle, 0, 'YXZ')
      camera.position.set(0, 0, 20).applyQuaternion(camera.quaternion)
      camera.position.y += 2.71 * (1 - zoom)
      camera.zoom = 2 / T.MathUtils.lerp(10.92, side / 0.98, zoom)
      camera.updateProjectionMatrix()
      ground.material.opacity = 0.095 * (1 - swing)
      setProgress(progress)
      previous = progress
    }
    const dive = ease(progress, 0.04, 0.53)
    const shrink = 1 - ease(progress, 0.16, 0.51)
    pivot.visible = shrink > 0
    pivot.scale.setScalar(shrink)
    pivot.position.y = (4.43 + Math.sin(time * 1.55) * 0.135) * (1 - dive)
    pivot.rotation.set(
      -0.2 - 0.1 * Math.sin(time * 0.83) - dive * 1.37,
      Math.PI / 4 - 0.2 + 0.17 * Math.sin(time * 0.76),
      0,
      'YXZ',
    )
    blade.rotation.z = 0.32 + time * 0.24 + Math.PI * 2.4 * dive
    dial.group.visible = progress < 0.5
    dial.group.scale.setScalar(1 + 0.08 * dive)
    dial.ink.opacity = (0.86 + 0.13 * Math.cos(time * 1.55)) * (1 - ease(progress, 0.28, 0.5))
    move(time, progress)
    renderer.render(scene, camera)
    const state =
      progress !== end ? (showing ? 'revealing' : 'restoring') : showing ? 'qr' : 'shuriken'
    if (canvas.dataset.scene !== state) {
      canvas.dataset.scene = state
      revealed(state === 'qr')
    }
    if (!motion.matches && !document.hidden && (!showing || progress < 1))
      frame = requestAnimationFrame(render)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    last = performance.now()
    render(last)
  }
  function resize() {
    const size = canvas.clientWidth
    if (!size || signal.aborted) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1400 / size))
    renderer.setSize(size, size, false)
    refresh()
  }
  const observer = new ResizeObserver(resize)
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      light.shadow.dispose()
      scene.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) obj.dispose()
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          obj.material.dispose()
        }
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
    { once: true },
  )
  motion.addEventListener('change', refresh, { signal })
  document.addEventListener('visibilitychange', refresh, { signal })
  observer.observe(canvas)
  resize()
  return (next: boolean) => {
    showing = next
    refresh()
  }
}
