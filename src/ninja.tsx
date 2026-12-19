import { memo, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { blade, duration, ease, joint, pose, rad, type Point } from './choreography'

const ink = '#171127',
  violet = '#53328d',
  lilac = '#ba8bff',
  paper = '#fff2d5'
const translate = (x: number, y: number) => 'translate(' + x + ' ' + y + ')'
const mix = (a: number, b: number, k: number) => a + (b - a) * k

// Separate scenery planes keep the horizon behind the character during the dolly.
const Garden = memo(function Garden() {
  return (
    <>
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stopColor="#371279" />
          <stop offset=".52" stopColor="#944cf2" />
          <stop offset="1" stopColor="#ffc1d1" />
        </linearGradient>
        <linearGradient id="moon" x2="0" y2="1">
          <stop stopColor="#fff9df" />
          <stop offset="1" stopColor="#ffafbc" />
        </linearGradient>
        <g id="pine" fill="#351865">
          <path d="M0 0L-5 14 -2 13 -9 24 -4 23 -13 36 -2 33 -2 42H2V34L12 35 4 24 9 26 3 13 6 14Z" />
        </g>
      </defs>
      <path fill="url(#dusk)" d="M-140-10H430V192H-140Z" />
      <g transform="translate(109 90)">
        <circle r="77" fill="none" stroke="#ffdcdb" strokeOpacity=".4" strokeWidth=".6" />
        <circle r="69" fill="url(#moon)" />
        <circle r="73" fill="none" stroke="#ffdcdb" strokeOpacity=".5" strokeDasharray="1 6" />
      </g>
      <path
        fill="#ffc8df"
        opacity=".57"
        d="M-50 55H88L48 59 76 61H-50ZM304 76H132L174 79H153L190 82H304ZM-20 101H116L45 105H-20Z"
      />
      <path
        fill="#b37ae6"
        d="M-80 157L19 114 39 122 97 76 111 76 122 86 150 104 202 124 230 111 336 152V197H-80Z"
      />
      <path
        fill="#ffe0e2"
        d="M57 108L97 76 111 76 123 87 148 104 119 93 125 101 109 92 104 99 97 90 76 106 83 96Z"
      />
      <path
        fill="#8746c1"
        d="M-80 156L12 117 49 142 96 127 127 143 223 105 255 122 306 94 370 176V194H-80Z"
      />
      <path fill="#5a279c" d="M-40 98L67 154 102 147 148 164 205 132 247 141 321 91V197H-40Z" />
      <g fill="#462078" transform="translate(52 96)">
        <path d="M0-22L2 0H-2ZM-3-11H3V-9H-3ZM-4-6H4V-4H-4ZM-10 3H10V61H-10Z" />
        {[0, 16, 32].map((y, i) => (
          <g key={y} transform={translate(0, y) + ' scale(' + (1 + i * 0.22) + ')'}>
            <path d="M0-2Q-9 6-24 4L-16 9H16L24 4Q8 6 0-2M-13 9H13V16H-13Z" />
            <path d="M-9 10H-7V13H-9ZM-4 10H-2V13H-4ZM2 10H4V13H2ZM7 10H9V13H7Z" fill="#ffb2a1" />
          </g>
        ))}
      </g>
      <path fill="#d598ff" d="M-40 153H128L-40 159ZM139 138H350L215 143H176L207 141Z" />
      {Array.from({ length: 37 }, (_, i) => (
        <use
          key={i}
          href="#pine"
          transform={
            translate(i * 11 - 44, 129 + Math.sin(i * 2) * 10 + Math.sin(i * 0.41) * 16) +
            ' scale(' +
            (1.35 + Math.cos(i * 7) * 0.42) +
            ')'
          }
        />
      ))}
      <path fill="#331661" d="M-90 141L77 164 113 159 168 172 315 149 390 178V194H-90Z" />
      <g fill="#26134a">
        <path d="M199 56Q246 68 304 54L297 65Q252 74 205 66ZM207 69H294V73H207ZM212 84H293V89H212Z" />
        <path d="M224 62H232L227 180H216ZM270 62H278L284 179H273ZM246 72H256V89H246Z" />
        <path d="M209 66Q251 73 294 65L285 68 246 71Z" fill="#ff9f93" />
      </g>
    </>
  )
})

function Roof() {
  return (
    <g>
      <path fill="#1b1035" d="M-110 183H390V290H-110Z" />
      <path fill="#6d43ac" d="M-110 183H390V186H-110ZM-110 200H390V202H-110Z" />
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          fill="#392162"
          d={`M${i * 18 - 64} 186l${(i - 12) * 1.1} 12h14l${(12 - i) * 1.1} -12Z`}
        />
      ))}
      <path fill="#402266" d="M-110 205H390V211H-110Z" />
    </g>
  )
}
const Tiles = memo(Roof)

function Limb({
  a,
  b,
  width,
  wrap = false,
}: {
  a: Point
  b: Point
  width: number
  wrap?: boolean
}) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  return (
    <g
      transform={
        translate(...a) +
        ' rotate(' +
        Math.atan2(dy, dx) / rad +
        ') scale(' +
        Math.hypot(dx, dy) / 30 +
        ' ' +
        width / 10 +
        ')'
      }
    >
      <path fill={ink} d="M-5-6L2-10 18-9 21-7 29-8 34-2 32 7 10 10-4 7-7 0Z" />
      <path fill="#382259" d="M-2-5L4-8 18-7 14-4 25-5 19 0 4 5 9 0Z" />
      <path fill="#8250c2" d="M0-5L4-8 16-7 6-6 3-3Z" />
      {wrap && (
        <>
          <path d="M6-8L26-7 28 6 8 8Z" fill={violet} />
          <path d="M7-7L22-3 12-6 22-7 27-5 14-2 26 0 9 2 19 4 10 7Z" fill="#9866e1" />
          <path d="M10 3L24 0 15 4 27 3 26 6 11 7Z" fill="#30184e" />
        </>
      )}
    </g>
  )
}
function Leg({ hip, foot, side }: { hip: Point; foot: Point; side: number }) {
  const knee = joint(hip, foot, 33, side)
  return (
    <g>
      <Limb a={hip} b={knee} width={13} />
      <Limb a={knee} b={foot} width={8} wrap />
      <path transform={translate(...foot)} fill={ink} d="M-5-7L5-6 7 3H-15Q-19-2-5-7Z" />
    </g>
  )
}
function Arm({ shoulder, hand }: { shoulder: Point; hand: Point }) {
  // Foreshorten the upper arm as the wrist passes in front of the shoulder.
  const reach = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1])
  const elbow = joint(shoulder, hand, 25 * (0.27 + 0.73 * ease(reach, 4, 25)), -1)
  return (
    <g>
      <Limb a={shoulder} b={elbow} width={10} />
      <Limb a={elbow} b={hand} width={7} wrap />
      <g transform={translate(...hand)}>
        <path d="M-7-3L-2-7 5-5 7 2 3 6-5 5-8 1Z" fill={ink} />
        <path d="M-6-2L-2-5 3-4-3-2 1 0-5 0Z" fill="#8052bc" />
      </g>
    </g>
  )
}

const throws = [1.72, 2, 2.29].map((time, index) => ({
  time,
  hand: index === 1 ? pose(time).right : pose(time).left,
  height: [-44, 1, 37][index],
}))
function Stars({ t }: { t: number }) {
  return (
    <>
      {throws.map(({ time, hand, height }) => {
        const u = (t - time) / 0.66
        if (u < 0 || u > 1) return null
        const x = hand[0] - 205 * u,
          y = hand[1] + height * u + 14 * u * u
        return (
          <g
            className="shuriken"
            key={time}
            transform={translate(x, y) + ' rotate(' + (-height * 0.26 - 6 * u) + ')'}
          >
            <path
              fill="#fff3da"
              opacity=".8"
              transform={'scale(' + ease(u, 0, 0.24) + ' 1)'}
              d="M0-2L60 0 0 2ZM11-6L58-4 22-4ZM8 5L45 6 22 7Z"
            />
            <g transform={'rotate(' + -u * 820 + ') scale(' + (0.45 + 2.1 * u) + ')'}>
              {[0, 90, 180, 270].map((angle) => (
                <g key={angle} transform={'rotate(' + angle + ')'}>
                  <path fill="#19112b" d="M-5 0Q-5-9 3-16L2-10 5-3 2 3Z" />
                  <path fill={paper} d="M-4-4L2-14-1-5Z" />
                </g>
              ))}
              <circle r="4" fill="#53228e" stroke={ink} strokeWidth="2" />
              <circle r="2" fill={paper} />
            </g>
          </g>
        )
      })}
    </>
  )
}

function Sword({ t }: { t: number }) {
  const { hand, angle, draw } = blade(t)
  return (
    <g transform={translate(hand[0], hand[1]) + ' rotate(' + angle + ')'}>
      <path d="M-17-2.8H8V2.8H-17Z" fill={ink} stroke="#c486f0" strokeWidth="1" />
      <path d="M-15-2L-12 2-9-2-6 2-3-2 0 2 3-2" fill="none" stroke={lilac} strokeWidth="1.5" />
      <path d="M6-8H10V8H6Z" fill="#ffbb7e" stroke={ink} strokeWidth="1.5" />
      {draw > 0 && <path fill={ink} d="M-6-4L3-5 5-2 4 4-5 5-7 0Z" />}
      {draw > 0 && (
        <g transform={'translate(10) scale(' + draw + ' 1)'}>
          <path fill={paper} stroke={ink} strokeWidth="1.2" d="M0-3Q49-2 76-8Q68 2 0 3Z" />
          <path fill="#9675f4" d="M0-2Q46-2 72-7Q54-3 0 0Z" />
          {t > 3.08 && t < 3.48 && (
            <path
              fill="white"
              transform={
                translate(70 * ease(t, 3.08, 3.48), -3) +
                ' scale(' +
                Math.sin((Math.PI * (t - 3.08)) / 0.4) +
                ')'
              }
              d="M0-15L2-2 12 0 2 2 0 15-2 2-12 0-2-2Z"
            />
          )}
        </g>
      )}
    </g>
  )
}

// The sweep is sampled from the sword tip, tapering with the age of the trail.
function Slash({ t, start }: { t: number; start: number }) {
  const elapsed = t - start
  if (elapsed < 0.04 || elapsed > 0.45) return null
  const tip = (u: number) => {
    const { hand, tip } = blade(t - Math.min(0.2, elapsed) * u)
    const width = Math.sin(Math.PI * u) * 0.23
    return { tip, inner: tip.map((v, i) => mix(v, hand[i], width)) }
  }
  const edge = Array.from({ length: 20 }, (_, i) => tip(i / 19))
  const outline = edge.map((p) => p.tip)
  const d =
    'M' +
    outline.join('L') +
    'L' +
    edge
      .reverse()
      .map((p) => p.inner)
      .join('L') +
    'Z'
  return (
    <g className="cutTrail" opacity={1 - ease(elapsed, 0.25, 0.45)}>
      <path d={d} fill="#ff69bc" stroke="#fa70ce" strokeWidth="6" opacity=".65" />
      <path d={d} fill="#fff3e7" />
      <path
        d={'M' + outline.join('L')}
        fill="none"
        stroke="white"
        strokeWidth="1.2"
        transform="translate(-2 -4)"
      />
    </g>
  )
}

function Fighter({ t, children }: { t: number; children: ReactNode }) {
  const { x, y, lean, pitch, head, left, right, frontFoot, backFoot } = pose(t)
  const portrait = 1 - ease(t, 0.05, 0.32) + ease(t, 5.72, 6.13)
  const breeze = Math.sin(t * 8) * 4 + Math.sin(4 * t) * 6
  const cloth = {
    '--portrait': portrait,
    '--eyes': 1 - 0.94 * (ease(t, 0.09, 0.16) - ease(t, 0.16, 0.23)),
    '--wind':
      'scaleX(' +
      (1 + 0.12 * Math.sin(6 * t) * (1 - portrait)) +
      ') rotate(' +
      (breeze + lean * 0.8) * (1 - portrait) +
      'deg)',
  } as CSSProperties
  return (
    <g style={cloth}>
      <g opacity={ease(t, 0, 0.1) - ease(t, 6.04, duration)}>
        <Leg hip={[x + 9, y]} foot={backFoot} side={-1} />
        <Leg hip={[x - 9, y]} foot={frontFoot} side={1} />
        <Arm shoulder={[x + lean * 0.6 - 13, y - 32]} hand={left} />
        <g transform={translate(x, y)}>
          <g transform={'skewX(' + -lean * 0.86 + ')'}>
            <path fill={ink} d="M-18-40Q0-52 19-40L25-24 17-14 21 13 2 8-22 15-17-13-23-30Z" />
            <path
              fill="#412368"
              d="M-16-34L16-31 13-12 5-7-13-10-10-17-18-26ZM-16-3L-2 2-19 11ZM10 0L16-5 18 8Z"
            />
            <path fill="#241440" d="M-17-31L16-20 13-9-16-23ZM-14-16L16-31 11-18-8-9Z" />
            <path fill="#9d6dec" d="M-17-31L16-19-10-26ZM12-29L-14-12 2-19Z" />
          </g>
          <path d="M-20-10L19-13 20-4-18-1Z" fill="#7233d2" />
          <path d="M-18-10L18-12-9-7ZM-4-5L19-8 17-4Z" fill="#d499ff" />
          <path d="M-6-10L2-13 5-6-3-2Z" fill="#fbb174" />
          <g transform="translate(6 -6) rotate(24)">
            <path d="M0-4L73-3Q83-2 75 3L0 4Z" fill={ink} />
            <path d="M1-2H72L12 0Z" fill={violet} />
            <path d="M1-3H5V3H1ZM72-3H75V3H72Z" fill="#f6ae7c" />
          </g>
        </g>
        {t < 3.17 && <Sword t={t} />}
        <Arm shoulder={[x + lean * 0.65 + 13, y - 32]} hand={right} />
      </g>
      <g transform={translate(...head) + ' rotate(' + pitch + ') scale(.34) translate(-144 -149)'}>
        {children}
      </g>
      {t >= 3.17 && (
        <g opacity={1 - ease(t, 5.03, 5.38)}>
          <Sword t={t} />
        </g>
      )}
    </g>
  )
}

function Sparks({ t }: { t: number }) {
  return (
    <>
      {[1.29, 1.5, 3.78, 4.27, 4.68].map((time, index) => {
        const u = (t - time) / 0.47
        if (u < 0 || u > 1) return null
        const landing = index < 2
        const origin = landing ? [index === 0 ? 210 : 151, 186] : blade(time).tip
        return (
          <g key={time} transform={translate(origin[0], origin[1])} opacity={1 - u * u}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (landing ? -i * 16 : i * 137) * rad
              const speed = 22 + (i % 5) * 11
              const dist = speed * (1 - (1 - u) ** 3)
              return (
                <path
                  key={i}
                  fill={i % 2 ? paper : '#ff98ce'}
                  d="M0-1L10 0 0 1-3 0Z"
                  transform={
                    translate(
                      Math.cos(a) * dist,
                      Math.sin(a) * dist * (landing ? 0.35 : 1) + u * u * 16,
                    ) +
                    ' rotate(' +
                    a / rad +
                    ') scale(' +
                    (1 - u) +
                    ')'
                  }
                />
              )
            })}
          </g>
        )
      })}
    </>
  )
}

const cuts = [3.54, 4.02, 4.44]
function Frame({ t, children }: { t: number; children: ReactNode }) {
  const { head, x } = pose(t)
  const fade = ease(t, 0.08, 0.73) - ease(t, 5.56, duration)
  const pull = ease(t, 0.06, 1.11)
  const close = ease(t, 4.88, 5.64)
  const settle = ease(t, 5.65, duration)
  const wide = pull - close
  const shake = cuts.reduce((sum, start) => {
    const u = t - start - 0.2
    return sum + (u > 0 ? Math.sin(u * 70) * Math.exp(-19 * u) * 3 : 0)
  }, 0)
  const zoom =
    mix(0.93 / 0.34, 1, pull) +
    3.95 * close -
    (4.95 - 0.93 / 0.34) * settle +
    0.13 * (ease(t, 1.46, 2.53) - ease(t, 2.88, 3.45))
  const focusX = mix(head[0], 144 + (x - 144) * 0.29, wide)
  const focusY = mix(head[1], 111, wide)
  const eyeY = mix(155.57, 112, pull) + 43.57 * settle
  const camera =
    translate(143.92 + shake, eyeY + shake * 0.55) +
    ' scale(' +
    zoom +
    ') ' +
    translate(-focusX, -focusY)
  return (
    <g className="ninjaScene">
      <g opacity={fade}>
        <path d="M0 0H288V224H0Z" fill="#501697" />
        <g
          transform={
            'translate(144 100) scale(' +
            (1 + (zoom - 1) * 0.16) +
            ') ' +
            translate(-144 - (focusX - 144) * 0.4, -100)
          }
        >
          <Garden />
        </g>
      </g>
      <g className={close > 0.8 ? 'closeUp' : undefined} transform={camera}>
        <g opacity={fade}>
          <Tiles />
          <ellipse cx={x} cy="187" rx="53" ry="4" fill="#130d28" opacity=".8" />
        </g>
        <Fighter t={t}>{children}</Fighter>
        <Stars t={t} />
        {cuts.map((start) => (
          <Slash key={start} t={t} start={start} />
        ))}
        <Sparks t={t} />
      </g>
      <g opacity={fade}>
        {Array.from({ length: 15 }, (_, i) => {
          const k = (i % 3) + 1
          const drift = t * (15 + k * 12) + close * 91
          return (
            <path
              key={i}
              d="M-5 0Q0-4 5-1L3 0 5 1Q-2 3-5 0"
              fill={i % 2 ? '#ffb4d2' : '#e2afff'}
              transform={
                translate(((i * 107 + drift) % 340) - 25, 10 + i * 13 + Math.sin(i + 3 * t) * 10) +
                ' rotate(' +
                (t * 114 + i * 91) +
                ') scale(' +
                k * 0.32 +
                ')'
              }
            />
          )
        })}
      </g>
    </g>
  )
}

export function NinjaSequence({
  pulse,
  finish,
  children,
}: {
  pulse: number
  finish?: (n: number) => void
  children: ReactNode
}) {
  const [time, setTime] = useState<number | null>(null)
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (!pulse || !finish) return
    if (reduced) {
      const timeout = window.setTimeout(() => finish(0), 1200)
      return () => clearTimeout(timeout)
    }
    setTime(0)
    let frame: number
    const start = performance.now()
    function step(now: number) {
      const elapsed = Math.max(0, now - start) / 1000
      if (elapsed >= duration) {
        finish?.(0)
        return
      }
      setTime(elapsed)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [pulse, finish, reduced])
  if (!pulse || reduced || time === null)
    return (
      <g
        className={time === null ? 'portrait' : 'portrait settled'}
        transform="translate(10 17) scale(.93)"
      >
        {children}
      </g>
    )
  return <Frame t={time}>{children}</Frame>
}
