import { joint, pose, rad, type Point, type ArmPose } from './choreography'

const ink = '#100d24'
const at = (p: number[], angle = 0) => `translate(${p[0]} ${p[1]}) rotate(${angle})`

// The costume keeps its thickness in perspective. Only its length along the
// bone is foreshortened. Each sleeve overlaps the bracer at the elbow.
function Sleeve({
  a,
  b,
  leg = false,
  lower = false,
}: {
  a: number[]
  b: number[]
  leg?: boolean
  lower?: boolean
}) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const length = Math.hypot(dx, dy)
  const size = leg ? (lower ? 1.09 : 1.32) : lower ? 0.83 : 0.97
  return (
    <g transform={at(a, Math.atan2(dy, dx) / rad)}>
      <circle r={6.8 * size} fill={ink} />
      <g transform={`scale(${length / 30} ${size})`}>
        {lower ? (
          <>
            <path fill={ink} d="M-5-5Q-1-11 9-9Q19-7 29-6C36-5 36 6 30 6Q16 7 9 9Q-5 12-5-5Z" />
            <path fill="#34295a" d="M-3-3Q0-10 10-7L26-4Q31 0 27 4L5 6Z" />
            <path fill="#705498" d="M1-5Q5-9 12-7L26-4Q13-4 7 0L12-4Q4-4 1 2Z" />
            {[4, 10, 16, 22].map((x) => (
              <g key={x} transform={`translate(${x} 0) scale(1 ${1 - x * 0.015})`}>
                <path d="M-2-8Q4-3 2 8L6 7Q8-3 1-8" fill="#191530" />
                <path d="M-2-8Q2-5 3 1Q3-6 1-8Z" fill="#ba97fa" />
              </g>
            ))}
            <path d="M24-6Q28-2 27 6H29Q31-2 27-6Z" fill="#9867ee" />
            <path d="M0-6Q5-11 12-7Q6-8 3-4" fill="#d0afff" />
          </>
        ) : (
          <>
            <path fill={ink} d="M-6-6Q-2-12 11-11Q22-9 27-9Q35-8 33 1Q34 7 25 9Q9 14-5 6Z" />
            <path
              fill="#302458"
              d="M-5-3Q-4-10 10-9Q19-7 27-8Q22-2 16-2Q22 0 30-3Q27 4 14 4L17 7Q-5 8-5-3Z"
            />
            <path fill="#584181" d="M-4-4C1-11 8-9 15-8Q6-8 2-5Q12-7 20-6Q8-4 0 2Z" />
            <path fill="#ab83f1" d="M-5-4Q0-11 10-9Q1-8-5-1Z" />
            <path fill="#1a1432" d="M2 7Q17-6 25-5Q15-2 13 3L25 1Q17 7 2 7Z" />
            <path fill="#7859a4" d="M20 0Q26-4 28-7Q28-3 20 0" />
          </>
        )}
      </g>
    </g>
  )
}

export function Leg({ hip, foot, front }: { hip: Point; foot: Point; front: boolean }) {
  const knee = joint(hip, foot, 35, front ? 1 : -0.48)
  const lift = 183 - foot[1]
  return (
    <g>
      <Sleeve a={hip} b={knee} leg />
      <Sleeve a={knee} b={foot} leg lower />
      <g transform={at(foot, -Math.max(0, lift) * 1.5) + (front ? '' : ' scale(-1 1)')}>
        <path fill={ink} d="M-6-8L5-7Q8 4 4 4H-16C-22 4-20-1-14-2Q-7-4-6-8Z" />
        <path fill="#45316d" d="M-6-7L4-6 2-4-5-3-9-2Z" />
        <path fill="#7960ac" d="M-17 0L-11-2-8-2ZM-6-5L0-4-5-3Z" />
        <path fill="#060816" d="M-18 2H6V4H-17Z" />
      </g>
    </g>
  )
}

// Open the fingers on release, then gather the hand back into a guard.
export function Glove({ p, angle, open = 0 }: { p: number[]; angle: number; open?: number }) {
  return (
    <g transform={at(p, angle) + ` scale(${1 + Math.max(0, p[2] ?? 0) * 0.011})`}>
      <path fill={ink} d="M-6-3Q-2-7 4-5C9-3 8 4 3 5Q-3 7-6 2Z" />
      <path fill="#4c367e" d="M-5-2Q-2-6 4-4Q-2-2-3 2Z" />
      <path fill="#ac82eb" d="M-5-2Q-3-6 1-5Q-3-4-5-2Z" />
      {[0, 1, 2, 3].map((i) => {
        const reach = 3.4 + open * [5, 6, 5, 3][i] - i * 0.16
        return (
          <g key={i} transform={at([1.3, -3.1 + i * 2.05], (i - 1.5) * open * 13)}>
            <path
              d={`M0-1Q${reach + 2}-1.5 ${reach + 1} .6 Q${reach} 1.7 0 1Z`}
              fill="#2a2046"
              stroke={ink}
              strokeWidth="1"
            />
            <path d={`M1-.8Q${reach + 1}-1.3 ${reach} .4Q${reach}-.5 1-.2Z`} fill="#e5a182" />
          </g>
        )
      })}
      <g transform={`rotate(${open * 41})`}>
        <path d="M-4 2Q-2 6 3 4Q6 2 4 1Q1 2-1 0Z" fill="#483367" stroke={ink} strokeWidth="1" />
        <path d="M-2 1Q1 3 4 1Q1 4-2 1" fill="#a97dde" />
      </g>
    </g>
  )
}

export function Arm({ arm, open, grip }: { arm: ArmPose; open: number; grip?: boolean }) {
  const { shoulder, elbow, wrist } = arm
  const angle = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) / rad
  return (
    <g>
      <Sleeve a={shoulder} b={elbow} />
      <Sleeve a={elbow} b={wrist} lower />
      {!grip && <Glove p={wrist} angle={angle} open={open} />}
    </g>
  )
}

type Body = ReturnType<typeof pose>

// Chest and belt are on different axes. The lapels track the twist rather
// than sliding across an unchanging silhouette.
export function Tunic({ body }: { body: Body }) {
  const { x, y, chest, roll, turn } = body
  const seam = (turn - 90) * 0.19
  return (
    <g transform={at([x, y])}>
      <g transform={`matrix(1 ${roll / 60} ${(x - chest[0]) / 36} ${(y - chest[1]) / 36} 0 0)`}>
        <path
          fill={ink}
          d="M-21-35C-19-49 20-49 21-34C23-23 13-17 19-8Q2 6-18-3C-14-22-25-20-21-35Z"
        />
        <path fill="#302055" d="M-18-32Q-14-43 15-39Q21-31 10-13L14-8Q-11-5-17-20L-14-20Z" />
        <path fill="#594492" d="M-18-32Q-16-41 8-40Q-8-35-15-23ZM-16-19Q-14-16-6-18L-15-12Z" />
        <path
          fill="#100e26"
          d={`M-19-36Q-10-27 ${seam}-22Q12-34 14-42L18-38Q12-21 ${seam + 4}-19L14-15Q-4-11-15-13L${seam - 4}-19Z`}
        />
        <path fill="#8565ce" d={`M14-41Q10-26 ${seam}-18L${seam - 6}-14Q7-32 10-40Z`} />
        <path fill="#17112f" d="M-17-14L16-21 10-14 17-11-14-7Z" />
        <path fill="#8058c4" d="M-17-14L8-16-11-11Z" />
      </g>
      <path fill={ink} d="M-17-8L14-8Q17 2 29 13Q13 13 0 6Q-10 16-29 15Q-19 0-17-8Z" />
      <path
        fill="#493175"
        d="M-16-5L-3 0Q-8 6-18 9L-11 2Q-16 8-23 10ZM5 0L16-3Q17 6 22 9Q13 6 5 0Z"
      />
      <g transform={`rotate(${-roll * 0.4})`}>
        <path fill={ink} d="M-20-12L20-10 18 1-19-2Z" />
        <path fill="#6f37d1" d="M-19-11L18-9 18-1-19-4Z" />
        <path fill="#c9a1ff" d="M-19-11L14-8-14-8ZM-10-5L17-6 16-4Z" />
        <path fill="#26144f" stroke="#ffc797" strokeWidth="1.3" d="M-8-12H2V-3H-8Z" />
        <path fill="#ffd59b" d="M-3-11L0-7-3-4-6-7Z" />
      </g>
      <g transform="translate(6 -6) rotate(24)">
        <path d="M0-4L73-3Q83-2 75 3L0 4Z" fill={ink} />
        <path d="M1-2H72L12 0Z" fill="#6947ac" />
        <path d="M1-3H5V3H1ZM72-3H75V3H72Z" fill="#f6ae7c" />
      </g>
    </g>
  )
}

// Two strips of cloth follow the neck with progressively delayed motion.
// Draw both edges from the same curve so the highlight follows each fold.
export function Scarf({ clock, rush, lift }: { clock: number; rush: number; lift: number }) {
  return (
    <g>
      {[0, 1].map((i) => {
        const length = (i ? 83 : 96) + rush * 0.55
        function edge(start: number, end: number, side: number) {
          const points = []
          for (let j = start; ; j += Math.sign(end - start)) {
            const u = j / 22
            const phase = clock * 5.8 - u * 8 + i * 1.6
            const y =
              u * ((i ? 1 : -19) + lift * 0.92) +
              Math.sin(phase) * (3 + 6 * u) +
              Math.sin(phase * 0.57) * u * 8
            const w = (i ? 3.3 : 6) * (1 - 0.85 * u * u) * (1 + 0.26 * Math.cos(phase))
            points.push([u * length + 3, y + side * w].join(' '))
            if (j === end) return points.join('L')
          }
        }
        const top = edge(0, 22, -1)
        return (
          <g key={i}>
            <path
              d={'M' + top + 'L' + edge(22, 0, 1) + 'Z'}
              stroke={ink}
              strokeWidth="1.2"
              fill={i ? '#341568' : '#6026b7'}
            />
            <path d={'M' + top + 'L' + edge(22, 0, -0.54) + 'Z'} fill={i ? '#9957ff' : '#d0a0ff'} />
            <path d={'M' + edge(0, 19, 0.1) + 'L' + edge(19, 0, 1) + 'Z'} fill="#29134d" />
          </g>
        )
      })}
    </g>
  )
}
