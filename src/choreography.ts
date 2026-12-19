// Stage units match the poster's 288 × 224 viewBox. Time is in seconds.
export type Point = [number, number]
type Keys = [number, ...number[]][]
export const duration = 6.15
export const rad = Math.PI / 180
export function ease(t: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

// Cubic interpolation with continuous speed through a pose and a stop at reversals.
function sample(keys: Keys, t: number) {
  const i = keys.findIndex(([time]) => time > t)
  if (i <= 0) return keys[i === 0 ? 0 : keys.length - 1].slice(1)
  const a = keys[i - 1],
    b = keys[i]
  const dt = b[0] - a[0],
    u = (t - a[0]) / dt
  return a.slice(1).map((start, j) => {
    const k = j + 1
    const delta = b[k] - start
    function tangent(index: number) {
      const prev = keys[index - 1],
        p = keys[index],
        next = keys[index + 1]
      if (!prev || !next) return 0
      const left = (p[k] - prev[k]) / (p[0] - prev[0])
      const right = (next[k] - p[k]) / (next[0] - p[0])
      return left * right <= 0 ? 0 : (2 * left * right) / (left + right)
    }
    return (
      start +
      delta * u * u * (3 - 2 * u) +
      dt * u * (1 - u) * ((1 - u) * tangent(i - 1) - u * tangent(i))
    )
  })
}

// Hip position, forward lean and head pitch. The hips load before each push-off.
const poses: Keys = [
  [0, 144, 151, 0, 0],
  [0.22, 144, 156, -5, 7],
  [0.8, 144, 120, -2, -3],
  [1.02, 138, 130, -8, -6],
  [1.27, 166, 121, -12, -8],
  [1.49, 185, 137, -11, -9],
  [1.62, 190, 130, -4, 2],
  [1.76, 177, 137, -17, -9],
  [1.91, 183, 129, -6, 2],
  [2.04, 174, 136, -15, -6],
  [2.19, 184, 128, -6, 0],
  [2.33, 174, 139, -16, -9],
  [2.65, 184, 145, -11, 7],
  [2.86, 189, 142, -5, 5],
  [3.12, 173, 126, -12, -6],
  [3.38, 178, 132, 4, 3],
  [3.57, 168, 137, -2, 1],
  [3.82, 135, 148, -18, -14],
  [4.02, 137, 141, -11, -8],
  [4.28, 151, 122, 4, 5],
  [4.46, 158, 131, 7, 7],
  [4.69, 129, 148, -18, -14],
  [4.91, 132, 147, -17, -8],
  [5.34, 143, 140, -5, 1],
  [5.75, 144, 147, 0, 0],
  [duration, 144, 151, 0, 0],
]

// Feet stay planted between steps. Lift describes the ankle's arc.
const steps: Keys = [
  [0, 123, 0, 165, 0],
  [1.01, 123, 0, 165, 0],
  [1.16, 123, 0, 188, 17],
  [1.28, 123, 0, 210, 0],
  [1.39, 139, 12, 210, 0],
  [1.5, 151, 0, 210, 0],
  [3.36, 151, 0, 210, 0],
  [3.53, 133, 12, 210, 0],
  [3.76, 109, 0, 210, 0],
  [3.84, 109, 0, 210, 0],
  [3.98, 109, 0, 191, 13],
  [4.19, 126, 0, 173, 0],
  [4.38, 126, 0, 173, 0],
  [4.51, 110, 11, 173, 0],
  [4.66, 93, 0, 173, 0],
  [5.12, 93, 0, 173, 0],
  [5.37, 118, 9, 173, 0],
  [5.55, 123, 0, 165, 0],
]

// Wrist positions relative to the belt. Alternate throws between the two hands.
const hands: Keys = [
  [0, -35, 11, 35, 11],
  [0.33, -37, 4, 33, 8],
  [0.84, -27, -4, 24, -5],
  [1.35, -42, -33, 18, -13],
  [1.55, 0, -43, 24, -20],
  [1.72, -64, -46, 16, -34],
  [1.82, -63, -36, 22, -46],
  [2, -25, -12, -48, -46],
  [2.12, 0, -47, -42, -29],
  [2.29, -64, -46, 20, -12],
  [2.46, -55, -28, 26, -6],
  [2.78, -34, -25, -3, -10],
  [2.88, -35, -32, -3, -10],
  [3.12, 16, -18, -42, -27],
  [3.38, 23, -34, 9, -68],
  [3.54, 4, -37, 15, -65],
  [3.77, 27, -15, -52, -21],
  [3.91, 34, -13, -48, -8],
  [4.03, 17, -17, -43, -12],
  [4.26, -23, -21, 0, -66],
  [4.44, -17, -35, 26, -61],
  [4.68, 30, -14, -49, -22],
  [4.92, 31, -16, -43, -9],
  [5.48, -27, -18, 26, 6],
  [duration, -35, 11, 35, 11],
]

export function pose(t: number) {
  const [x, y, lean, pitch] = sample(poses, t)
  const [lx, ly, rx, ry] = sample(steps, t)
  const [a, b, c, d] = sample(hands, t)
  return {
    x,
    y,
    lean,
    pitch,
    head: [x + lean, y - 55 + Math.abs(lean) * 0.35] as Point,
    frontFoot: [lx, 183 - ly] as Point,
    backFoot: [rx, 183 - ry] as Point,
    left: [x + a, y + b] as Point,
    right: [x + c, y + d] as Point,
  }
}

// Two-link inverse kinematics: the elbow or knee meets both bones at their joint.
export function joint(a: Point, b: Point, length: number, side: number): Point {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const distance = Math.max(0.001, Math.hypot(dx, dy))
  const bend =
    (side * Math.sqrt(Math.max(0, length * length - (distance * distance) / 4))) / distance
  return [a[0] + dx * 0.5 - dy * bend, a[1] + dy * 0.5 + dx * bend]
}

const angles: Keys = [
  [0, 24],
  [3.07, 24],
  [3.38, -32],
  [3.54, -50],
  [3.77, -197],
  [3.91, -213],
  [4.02, -207],
  [4.28, -61],
  [4.44, -24],
  [4.68, -194],
  [4.91, -204],
  [5.54, -257],
]
export function blade(t: number) {
  const { right, x, y } = pose(t)
  const [angle] = sample(angles, t)
  // The blade stays inside the sheath until the wrist pulls it clear.
  const draw = 0.56 * ease(t, 2.88, 3.12) + 0.44 * ease(t, 3.12, 3.22)
  const hand = t < 2.88 ? [x - 3, y - 10] : right
  const radius = 10 + draw * 76
  return {
    angle,
    hand,
    draw,
    tip: [
      hand[0] + radius * Math.cos(angle * rad) + 8 * Math.sin(angle * rad),
      hand[1] + radius * Math.sin(angle * rad) - 8 * Math.cos(angle * rad),
    ],
  }
}
