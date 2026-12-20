// Stage units match the poster's 288 × 224 viewBox. Time is in seconds.
export type Point = [number, number]
type Keys = [number, ...number[]][]
export const duration = 6.15

// Integrate a speed ramp so the scarf, petals, hands and projectiles
// slow down together, without freezing or snapping to a different pose.
const speed = duration / 5.45
const slowSpeed = 0.1
const ramp = 0.18
const rampTravel = (ramp * (speed + slowSpeed)) / 2
const enter = (2.36 - rampTravel) / speed
const hold = (2.6 - 2.36) / slowSpeed
const exit = enter + 2 * ramp + hold
const attackSeconds = exit + (duration - 2.6 - rampTravel) / speed

function sceneTime(seconds: number) {
  const rampDistance = (dt: number) => speed * dt - ((speed - slowSpeed) * dt * dt) / (2 * ramp)
  if (seconds < enter) return speed * seconds
  if (seconds < enter + ramp) return speed * enter + rampDistance(seconds - enter)
  if (seconds < exit - ramp) return 2.36 + (seconds - enter - ramp) * slowSpeed
  if (seconds < exit) return 2.6 + rampTravel - rampDistance(exit - seconds)
  return duration - (attackSeconds - seconds) * speed
}

// Queue each refusal, even on a rapid multi-click. Only the final click
// starts the fight clock; intermediate pauses never advance it.
const refusals = [0.46, 0.51, 0.56, 0.64]
export const clickCount = refusals.length + 1
export function timeline() {
  let completed = 0,
    elapsed = 0,
    clock = 0
  return (requested: number, dt: number) => {
    clock += dt
    const current = completed
    const attacking = current >= refusals.length
    const seconds = refusals[current] ?? attackSeconds
    if (completed < requested) elapsed += dt
    const u = Math.min(1, elapsed / seconds)
    if (u === 1) {
      elapsed = 0
      completed++
    }
    const shake =
      attacking || u === 0 || u === 1
        ? 0
        : (current % 2 ? -1 : 1) * Math.sin(u * 2 * Math.PI) * Math.sin(u * Math.PI)
    return {
      completed,
      clock: attacking ? clock - u * seconds + sceneTime(u * seconds) / speed : clock,
      resting: completed >= requested,
      shake,
      reaction: completed >= requested ? completed : current + 1,
      progress: u,
      t: completed === clickCount ? duration : attacking ? sceneTime(u * seconds) : 0,
    }
  }
}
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

// The stance widens, then the feet alternate advancing toward the viewer.
const poses: Keys = [
  [0, 144, 151, 0, 0],
  [0.22, 144, 155, 1, 3],
  [0.64, 144, 123, 0, -2],
  [0.85, 144, 121, 0, 0],
  [1.05, 139, 131, -4, -4],
  [1.34, 149, 130, 3, 4],
  [1.56, 147, 138, 4, 4],
  [1.72, 139, 133, -3, -4],
  [1.83, 138, 137, -2, -3],
  [2, 150, 132, 3, 5],
  [2.12, 152, 136, 2, 1],
  [2.29, 140, 135, -3, -4],
  [2.48, 138, 143, -1, 2],
  [2.79, 144, 144, 2, 4],
  [3.14, 151, 125, 4, 5],
  [3.39, 148, 131, -1, -3],
  [3.56, 140, 126, -9, -10],
  [3.78, 147, 143, 2, 5],
  [3.95, 151, 146, 8, 9],
  [4.1, 152, 129, 8, 7],
  [4.26, 141, 140, -3, -4],
  [4.39, 137, 142, -8, -8],
  [4.54, 141, 123, 0, 1],
  [4.68, 144, 144, 0, 0],
  [4.85, 144, 148, 0, 0],
  [5.22, 144, 135, 0, -1],
  [duration, 144, 151, 0, 0],
]
const steps: Keys = [
  [0, 123, 0, 165, 0],
  [0.95, 123, 0, 165, 0],
  [1.13, 123, 0, 178, 15],
  [1.29, 123, 0, 184, 0],
  [1.4, 113, 14, 184, 0],
  [1.5, 104, 0, 184, 0],
  [3.46, 104, 0, 184, 0],
  [3.6, 111, 16, 184, 0],
  [3.78, 118, -10, 184, 0],
  [3.96, 118, -10, 184, 0],
  [4.11, 118, -10, 174, 15],
  [4.26, 118, -10, 169, -8],
  [4.42, 118, -10, 169, -8],
  [4.55, 115, 12, 169, -8],
  [4.68, 109, -13, 169, -8],
  [5.62, 123, 0, 165, 0],
]

// Frontal at 90°. The winding shoulder recedes, then comes forward before release.
const rotation: Keys = [
  [0, 90, 0],
  [0.75, 91, -3],
  [1.14, 64, 4],
  [1.43, 100, -4],
  [1.59, 51, 7],
  [1.71, 127, 6],
  [1.79, 139, 4],
  [1.89, 109, -3],
  [1.99, 49, -6],
  [2.09, 43, -5],
  [2.18, 79, 3],
  [2.28, 132, 6],
  [2.42, 137, 2],
  [2.78, 63, -6],
  [3.16, 121, 5],
  [3.51, 126, -8],
  [3.76, 39, 7],
  [3.94, 54, 8],
  [4.1, 117, -3],
  [4.25, 50, 6],
  [4.38, 69, 3],
  [4.52, 98, -4],
  [4.68, 57, 4],
  [4.89, 68, 2],
  [5.37, 90, 0],
]

// Wrist targets relative to the belt. Positive Z is toward the lens.
const hands: Keys = [
  [0, -34, 6, 8, 32, 5, 9],
  [0.3, -39, -4, 8, 38, -3, 14],
  [0.77, -27, 5, 10, 27, 5, 10],
  [1.12, -32, -25, 24, 0, -30, 24],
  [1.36, 7, -37, 18, 30, -19, 18],
  [1.54, -45, -44, 12, 6, -33, 22],
  [1.62, -41, -64, 22, 19, -20, 16],
  [1.72, -14, -39, 50, 40, -13, 8],
  [1.79, -7, -27, 44, 38, -26, 10],
  [1.86, -25, -11, 23, 47, -62, 14],
  [1.93, -37, -12, 16, 47, -38, 29],
  [2, -36, -17, 10, 13, -40, 50],
  [2.08, -39, -26, 11, 3, -27, 40],
  [2.14, -48, -62, 16, 14, -11, 23],
  [2.2, -50, -14, 29, 29, -15, 13],
  [2.29, -5, -32, 50, 44, -19, 10],
  [2.4, 8, -18, 34, 40, -13, 10],
  [2.6, -24, -14, 16, 12, -5, 20],
  [2.78, -36, -25, 15, -3, -10, 12],
  [2.88, -34, -27, 14, -3, -10, 12],
  [3.1, -27, -14, 12, -40, -26, 17],
  [3.21, -31, -12, 12, -29, -38, 24],
  [3.38, -17, -23, 24, 22, -52, 25],
  [3.52, -27, -16, 15, 44, -69, 13],
  [3.61, -41, -17, 13, 37, -67, 25],
  [3.78, -40, -15, 8, 1, -29, 50],
  [3.91, -43, -26, 11, -28, -8, 19],
  [4.07, -39, -24, 10, -35, -57, 21],
  [4.14, -28, -13, 13, -28, -61, 30],
  [4.26, -38, -15, 13, 2, -31, 50],
  [4.36, -31, -16, 11, 39, -11, 23],
  [4.47, -21, -24, 21, 21, -58, 23],
  [4.55, -11, -56, 28, 8, -73, 20],
  [4.68, -23, -23, 25, 0, -33, 50],
  [4.78, -29, -17, 20, 1, -29, 49],
  [5.01, -18, -6, 11, -22, -30, 25],
  [5.13, 7, -5, 12, -42, -27, 15],
  [5.34, 9, -6, 12, -3, -10, 12],
  [5.4, 8, -7, 12, -3, -10, 12],
  [5.68, -29, 2, 12, 32, 2, 8],
  [duration, -34, 6, 8, 32, 5, 9],
]

type Vec = [number, number, number]
export type ArmPose = { shoulder: Vec; elbow: Vec; wrist: Vec }
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const add = (a: Vec, b: Vec, s: number): Vec => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]]
const unit = (v: Vec): Vec => add([0, 0, 0], v, 1 / Math.hypot(...v))

// Intersection of two spheres. Project a preferred elbow direction onto the
// bend plane so the forearm can cross the chest without flipping in screen space.
function arm(shoulder: Vec, target: Vec, near: boolean): ArmPose {
  const axis = unit(target)
  const reach = Math.hypot(...target)
  const distance = reach < 47 ? reach : 47 + 3.9 * Math.tanh((reach - 47) / 3.9)
  const along = (26 * 26 - 25 * 25 + distance * distance) / (2 * distance)
  // Transport the elbow direction from the camera plane. This stays
  // continuous when the wrist passes directly over the shoulder.
  const pole = unit([near ? 1 : -1, 1, 0])
  const bisector = add(axis, [0, 0, 1], 1)
  const normal = add(pole, bisector, -dot(axis, pole) / (1 + axis[2]))
  const elbow = add(add(shoulder, axis, along), normal, Math.sqrt(26 * 26 - along * along))
  return { shoulder, elbow, wrist: add(shoulder, axis, distance) }
}

export function pose(t: number, breath = 0) {
  const [x, y, lean, pitch] = sample(poses, t)
  const [lx, ly, rx, ry] = sample(steps, t)
  const [a, b, az, c, d, cz] = sample(hands, t)
  const [yawKey, rollKey] = sample(rotation, t)
  const turn = yawKey + 2.6 * breath,
    roll = rollKey - 0.62 * breath
  const yaw = turn * rad
  const chest: Point = [x + lean * 0.8, y - 36 + lean * lean * 0.009 - breath * 0.88]
  const offset = 16 * Math.sin(yaw)
  const depth = 16 * Math.cos(yaw)
  const near = arm(
    [chest[0] + offset, chest[1] + roll / 2, depth],
    [x + c - chest[0] - offset, y + d - chest[1] - roll / 2, cz],
    true,
  )
  // The free arm catches the pommel as the sword rises for the finisher.
  const grip = ease(t, 4.39, 4.55) - ease(t, 4.8, 4.99)
  const hilt = sample(sword, t)[0] * rad
  const holdX = near.wrist[0] - 12 * Math.cos(hilt)
  const holdY = near.wrist[1] - 12 * Math.sin(hilt)
  const far = arm(
    [chest[0] - offset, chest[1] - roll / 2, -depth],
    [
      x + a + (holdX - x - a) * grip - chest[0] + offset,
      y + b + (holdY - y - b) * grip - chest[1] + roll / 2,
      Math.hypot(az, 9) * (1 - grip) + grip * 17,
    ],
    false,
  )
  return {
    x,
    y,
    lean,
    pitch,
    turn,
    roll,
    near,
    far,
    chest,
    head: [x + lean * 1.23, chest[1] - 21 + Math.abs(lean) * 0.12] as Point,
    frontFoot: [lx, 183 - ly] as Point,
    backFoot: [rx, 183 - ry] as Point,
    left: [far.wrist[0], far.wrist[1]] as Point,
    right: [near.wrist[0], near.wrist[1]] as Point,
  }
}

// Two-link inverse kinematics: the elbow or knee meets both bones at their joint.
export function joint(a: Point, b: Point, length: number, side: number): Point {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const distance = Math.max(0.001, Math.hypot(dx, dy))
  // Foreshorten smoothly near full extension rather than snapping straight.
  const squared = length * length - (distance * distance) / 4
  const bend = (side * Math.sqrt((squared + Math.hypot(squared, 26)) / 2)) / distance
  return [a[0] + dx * 0.5 - dy * bend, a[1] + dy * 0.5 + dx * bend]
}

// Tilt the sword into the picture plane, continue past the camera, then
// let its weight carry the point down. Interpolate projected reach directly
// to avoid the velocity discontinuity of sqrt(1-depth²) at contact.
export const hits = [3.78, 4.26, 4.68]
const sword: Keys = [
  [0, 24, 0],
  [2.88, 24, 0],
  [3.1, 25, 0.7],
  [3.24, 8, 0.93],
  [3.42, -24, 0.99],
  [3.55, -40, 0.92],
  [3.64, -35, 0.82],
  [3.7, -48, 0.62],
  [3.78, -138, 0.015],
  [3.86, -208, 0.57],
  [3.94, -216, 0.89],
  [4.04, -183, 0.97],
  [4.11, -143, 0.9],
  [4.18, -127, 0.64],
  [4.26, -38, 0.015],
  [4.34, 38, 0.65],
  [4.39, 44, 0.81],
  [4.48, -29, 0.9],
  [4.54, -79, 0.89],
  [4.59, -90, 0.67],
  [4.62, -86, 0.43],
  [4.68, 0, 0.005],
  [4.74, 86, 0.48],
  [4.8, 92, 0.74],
  [4.9, 87, 0.8],
  [5.05, 32, 0.81],
  [5.13, 24, 0.51],
  [5.34, 24, 0],
]
export function blade(t: number) {
  const { right, x, y } = pose(t)
  const [angle, projection] = sample(sword, t)
  const hand: Point = t < 2.78 || t > 5.4 ? [x - 3, y - 10] : right
  const depth =
    (ease(t, 3.17, 3.39) - ease(t, 4.93, 5.13)) *
    Math.sqrt(Math.max(0, 1 - projection * projection))
  const length = 9 + 77 * projection
  const tip: Point = [
    hand[0] + length * Math.cos(angle * rad),
    hand[1] + length * Math.sin(angle * rad),
  ]
  return { hand, tip, angle, depth, projection }
}
