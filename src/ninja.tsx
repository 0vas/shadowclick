import { FlyingStar, Kunai, Steel } from './weapons'
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { blade, clickCount, duration, ease, hits, pose, rad, timeline } from './choreography'
import { Arm, Glove, Leg, Scarf, Tunic } from './fighter'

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

// Kunai leave each hand just before the wrist crosses the chest. Keep
// the point on that axis and project the grip behind it throughout flight.
const casts = [
  { time: 1.72, end: 2.61, hand: pose(1.72).left, star: { x: 133, y: 42, roll: -4 }, size: 0.61 },
  { time: 2, end: 2.68, hand: pose(2).right, star: { x: 155, y: 151, roll: 5 }, size: 0.61 },
  { time: 1.89, end: 2.68, hand: pose(1.89).right, size: 0.63, bearing: 52, roll: -38 },
  { time: 2.2, end: 2.74, hand: pose(2.2).left, size: 0.93, bearing: -34, roll: 24 },
  { time: 2.29, end: 2.77, hand: pose(2.29).left, star: { x: 144, y: 110, roll: -1 }, size: 0.92 },
]

function Salvo({ t }: { t: number }) {
  return (
    <>
      <Steel />
      {casts.map(({ time, end, hand, star, bearing, roll, size: initialSize }, i) => {
        const u = (t - time) / (end - time)
        if (u < 0 || u > 1) return null
        const depth = 1 / (1 - 0.945 * u)
        const size = initialSize * depth
        const spin = (t - 2.455 - i * 0.018) * 9.4 * (i % 2 ? -1 : 1)
        const approach = ease(u, 0, 0.74)
        const light = Math.sin(Math.PI * ease(u, 0.45, 0.95))
        return (
          <g
            key={i}
            transform={
              star
                ? translate(mix(hand[0], star.x, approach), mix(hand[1], star.y, approach))
                : translate(...hand)
            }
            opacity={1 - ease(u, 0.86, 1)}
          >
            {!star ? (
              <g className="kunai" transform={`scale(${size})`}>
                <Kunai light={light} depth={depth} bearing={bearing} roll={roll + u * 12} />
              </g>
            ) : (
              <g className="shuriken" transform={`scale(${size}) rotate(${star.roll})`}>
                <FlyingStar spin={spin} />
              </g>
            )}
          </g>
        )
      })}
    </>
  )
}

function Sword({ t }: { t: number }) {
  const { hand, angle, projection, depth } = blade(t)
  return (
    <g transform={translate(...hand) + ` rotate(${angle})`}>
      <path d="M-21-2.6H8V2.6H-21Z" fill={ink} stroke="#9874c4" strokeWidth=".65" />
      <path d="M-21-2.5H-18V2.5H-21Z" fill="#efba82" />
      <path
        d="M-18-2L-15 2-12-2-9 2-6-2-3 2 0-2 3 2 6-2M-18 2L-15-2-12 2-9-2-6 2-3-2 0 2 3-2 6 2"
        stroke="#9468d6"
        strokeWidth=".85"
        fill="none"
      />
      <ellipse
        cx="8"
        rx={1.5 + 5 * depth}
        ry="8.2"
        fill="#422536"
        stroke="#161026"
        strokeWidth="1.8"
      />
      <ellipse
        cx="9"
        rx={1 + 5 * depth}
        ry="7.6"
        fill="url(#gunmetal)"
        stroke="#ffc27f"
        strokeWidth="1.2"
      />
      <path d="M8-3H13V3H8Z" fill="#da955b" />
      {projection > 0 && (
        <g transform={`translate(9 0) scale(${projection} 1)`}>
          <path d="M0-3Q41 1 77 0Q68 7 0 3Z" stroke="#140d24" strokeWidth="1.5" fill="url(#edge)" />
          <path d="M0-2.8Q44 1 76 0Q48 4 0 .8Z" fill="url(#steel)" />
          <path d="M0 1Q45 4 73 1Q50 6 0 2.8" fill="#fff9e5" />
          <path d="M0-3H5V3H0Z" fill="#dda468" />
          {t > 3.05 && t < 3.46 && (
            <path
              d="M0-15L1-1 10 0 1 1 0 15-1 1-10 0-1-1Z"
              transform={
                translate(72 * ease(t, 3.05, 3.46), 1) +
                ` scale(${Math.sin(((t - 3.05) * Math.PI) / 0.41)})`
              }
              fill="white"
            />
          )}
        </g>
      )}
    </g>
  )
}

// Trace the real tip through the last fraction of a second. The tapered
// second edge follows points closer to the hilt, like an ink brush.
function Strike({ t, index }: { t: number; index: number }) {
  const age = t - hits[index]
  if (age < -0.145 || age > 0.28) return null
  const end = Math.min(t, hits[index] + 0.125)
  const start = Math.max(hits[index] - 0.145, t - 0.16)
  const samples = Array.from({ length: 21 }, (_, i) => blade(mix(start, end, i / 20)))
  function edge(offset: number) {
    return samples.map(({ tip, hand }, i) => {
      const w = offset * Math.sin((Math.PI * i) / 20)
      return [mix(tip[0], hand[0], w), mix(tip[1], hand[1], w)].join(' ')
    })
  }
  const sweep = (a: number, b: number) =>
    'M' + edge(a).join('L') + 'L' + edge(b).reverse().join('L') + 'Z'
  const flash = ease(age, -0.02, 0.02) - ease(age, 0.02, 0.132)
  const reach = 1 + ease(age, 0, 0.17)
  return (
    <g className="cutTrail" opacity={1 - ease(age, 0.13, 0.28)}>
      <path d={sweep(-0.04, 0.62)} fill="#aa61ff" opacity=".4" />
      <path d={sweep(-0.045, 0.24)} fill="#ecaeff" opacity=".8" />
      <path d={sweep(-0.045, 0.08)} fill="#fffeea" />
      <path d={sweep(-0.14, -0.11)} fill="#ffefe2" />
      <path d={sweep(0.28, 0.31)} fill="#fbe9ff" />
      {flash > 0 && (
        <g transform={`translate(144 108) rotate(${[-39, 39, 90][index]})`} opacity={flash}>
          <path d="M-124 0Q-16-7 129 0Q-1 8-124 0" fill="#d788ff" />
          <path d="M-141 0Q-5-3 147 0Q3 3-141 0M-47-5L0-3 85-7 15-3Z" fill="#fffee6" />
          <g transform={`scale(${reach})`}>
            <path fill={paper} d="M-43 0Q-3-1 0-16Q2-1 43 0Q2 1 0 16Q-2 1-43 0" />
            {[0, 19, 57, 126, 148, 182, 197, 259, 325, 341].map((a, i) => (
              <path
                key={i}
                transform={`rotate(${a}) translate(${11 + (i % 3) * 7} 0)`}
                d="M0 0L3-1 18 0 6 .5Z"
                fill={paper}
              />
            ))}
          </g>
        </g>
      )}
    </g>
  )
}

type Motion = ReturnType<ReturnType<typeof timeline>>

function Refusal({ motion, children }: { motion: Motion; children: ReactNode }) {
  const { shake, reaction, progress, resting, completed } = motion
  const intensity = Math.min(4, reaction)
  const turn = shake * (10 + intensity * 3)
  const tension = Math.sin(progress * Math.PI)
  const style = {
    '--head': `translate(${turn * 0.53}px,${Math.abs(turn) * 0.14}px) rotate(${turn * 0.38}deg) scaleX(${1 - Math.abs(turn) * 0.005})`,
    '--look': `translateX(${turn * 0.59}px) scaleY(${1 - 0.115 * intensity * tension})`,
    '--tie': `rotate(${-turn * 0.9}deg) scaleX(${1 + turn * 0.005})`,
  } as CSSProperties
  return (
    <g className="ninjaScene" data-rest={resting ? completed : undefined}>
      <g className="headShake" style={style} transform="translate(10 17) scale(.93)">
        {children}
        <g
          opacity={tension}
          transform={`translate(${175 + turn * 0.65} 105) rotate(14) scale(${(0.58 + intensity * 0.14) * tension})`}
        >
          {[0, 90, 180, 270].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle})`}
              d="M2-14Q3-4 14-3L14-1Q0-1 0-14Z"
              fill="#ff665c"
              stroke="#ff8471"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          ))}
        </g>
      </g>
    </g>
  )
}

function Fighter({ motion, children }: { motion: Motion; children: ReactNode }) {
  const { t, clock } = motion
  const body = pose(t)
  const { x, y, pitch, head, near, far, frontFoot, backFoot } = body
  const visible = ease(t, 0.05, 0.36) - ease(t, 5.65, 6.1)
  const previous = pose(t - 0.09)
  const open = (first: number, last = first) =>
    ease(t, first - 0.05, first + 0.01) - ease(t, last + 0.09, last + 0.22)
  const armed = t >= 2.78 && t <= 5.4
  const support = t >= 4.53 && t <= 4.82
  const face = translate(...head) + ' rotate(' + pitch + ')'
  const headSize = 0.34 + 0.045 * visible
  const eyes =
    1 -
    0.92 * (ease(t, 0.05, 0.15) - ease(t, 0.15, 0.25) + ease(t, 5.67, 5.75) - ease(t, 5.75, 5.87))
  return (
    <>
      <g transform={face} opacity={visible}>
        <g className="scarf" transform="translate(4 12)">
          <Scarf
            clock={clock}
            rush={previous.head[0] - head[0]}
            lift={previous.head[1] - head[1]}
          />
        </g>
      </g>
      <g opacity={visible}>
        <Leg hip={[x + 9, y]} foot={backFoot} front={false} />
        <Leg hip={[x - 9, y]} foot={frontFoot} front />
        <Tunic body={body} />
        {!armed && <Sword t={t} />}
      </g>
      <g
        transform={face + ` scale(${headSize}) translate(-144 -149)`}
        style={{ '--eyes': eyes, '--portrait': 1 - visible } as CSSProperties}
      >
        {children}
      </g>
      <g opacity={visible}>
        <Arm arm={far} grip={support} open={open(1.72) + open(2.2, 2.29)} />
        <Arm arm={near} open={open(1.89, 2)} grip={armed} />
        {armed && (
          <>
            <Sword t={t} />
            {support && <Glove p={far.wrist} angle={blade(t).angle - 90} />}
            <Glove p={near.wrist} angle={blade(t).angle + 90} />
          </>
        )}
      </g>
    </>
  )
}

function Sparks({ t }: { t: number }) {
  return (
    <>
      {[1.29, 1.5].map((time, index) => {
        if (time > t) return null
        const u = (t - time) / 0.38
        if (u < 0 || u > 1) return null
        const origin = [index === 0 ? 184 : 104, 186]
        return (
          <g key={time} transform={translate(origin[0], origin[1])} opacity={1 - u * u}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = -i * 16 * rad
              const speed = 22 + (i % 5) * 11
              const dist = speed * (1 - (1 - u) ** 3)
              return (
                <path
                  key={i}
                  fill={i % 2 ? paper : '#ff98ce'}
                  d="M0-1L10 0 0 1-3 0Z"
                  transform={
                    translate(Math.cos(a) * dist, Math.sin(a) * dist * 0.35 + u * u * 16) +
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

function Frame({ motion, children }: { motion: Motion; children: ReactNode }) {
  const { t, clock } = motion
  if (t === 0) return <Refusal motion={motion}>{children}</Refusal>
  const { head, x, y, frontFoot, backFoot } = pose(t)
  const fade = ease(t, 0.04, 0.34) - ease(t, 5.74, duration)
  const pull = ease(t, 0.06, 0.84)
  const close = ease(t, 4.93, 5.64)
  const settle = ease(t, 5.65, duration)
  const wide = pull - close
  const fight = ease(t, 3.03, 3.53) - ease(t, 4.81, 5.12)
  const shake = hits.reduce((sum, start) => {
    const u = t - start
    return sum + (u > 0 ? Math.sin(u * 42) * Math.exp(-14 * u) * 4 : 0)
  }, 0)
  // Interpolate camera magnification in log space for even apparent travel.
  const portraitScale = 0.93 / 0.34
  const zoom =
    portraitScale ** (1 - pull + settle) * 4.95 ** (close - settle) +
    0.29 * (ease(t, 0.3, 0.84) - ease(t, 2.87, 3.42)) +
    0.38 * fight +
    hits.reduce((sum, h) => sum + 0.27 * (ease(t, h - 0.15, h) - ease(t, h, h + 0.19)), 0)
  const focusX = mix(head[0], 144, wide)
  const focusY = mix(head[1], 112 - 5 * fight, wide) - Math.sin(Math.PI * close) * 5
  const eyeY = mix(155.57, 112, pull) + 43.57 * settle
  // Lean the camera into each strike and let it settle on the follow-through.
  const bank = hits.reduce(
    (sum, h, i) =>
      sum + [6, -6, 0][i] * (ease(t, h - 0.27, h - 0.08) - ease(t, h - 0.08, h + 0.13)),
    0,
  )
  const rush = hits.reduce(
    (sum, h) => sum + ease(t, h - 0.17, h - 0.01) - ease(t, h + 0.025, h + 0.18),
    0,
  )
  const camera =
    translate(143.92 + shake, eyeY + shake * 0.55) +
    ` rotate(${bank}) scale(` +
    zoom +
    ') ' +
    translate(-focusX, -focusY)
  return (
    <g className="ninjaScene attack">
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
          <ellipse cx={x} cy="187" rx={41 + (y - 120) * 0.48} ry="4" fill="#130d28" opacity=".72" />
          {[frontFoot, backFoot].map(([fx, fy], i) => (
            <ellipse
              key={i}
              cx={fx - 4}
              cy="186"
              rx="15"
              ry="2.5"
              fill="#100a20"
              opacity={ease(fy, 165, 183)}
            />
          ))}
        </g>

        {rush > 0 && (
          <g opacity={rush * 0.8} transform="translate(144 106)">
            {Array.from({ length: 50 }, (_, i) => {
              const a = i * 137
              const start = 114 - (28 + (i % 7) * 5) * rush
              return (
                <path
                  key={i}
                  fill={i % 3 === 0 ? '#24133e' : '#fff0ee'}
                  opacity={i % 4 === 0 ? 0.8 : 0.48}
                  transform={`rotate(${a})`}
                  d={`M${start} 0L169 -${1 + (i % 3)}V2Z`}
                />
              )
            })}
          </g>
        )}
        <Fighter motion={motion}>{children}</Fighter>
        {hits.map((time, index) => (
          <Strike key={time} t={t} index={index} />
        ))}
        <Salvo t={t} />
        <Sparks t={t} />
      </g>
      <g opacity={fade}>
        {Array.from({ length: 15 }, (_, i) => {
          const k = (i % 3) + 1
          const drift = clock * (15 + k * 12) + close * 91
          return (
            <path
              key={i}
              d="M-5 0Q0-4 5-1L3 0 5 1Q-2 3-5 0"
              fill={i % 2 ? '#ffb4d2' : '#e2afff'}
              transform={
                translate(
                  ((i * 107 + drift) % 340) - 25,
                  10 + i * 13 + Math.sin(i + 2 * clock) * 10,
                ) +
                ' rotate(' +
                (clock * 94 + i * 91) +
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
  const [motion, setMotion] = useState<Motion | null>(null)
  const clock = useRef(timeline())
  const active = pulse > 0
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
    if (!reduced || pulse !== clickCount || !finish) return
    const timeout = window.setTimeout(() => finish(0), 1000)
    return () => clearTimeout(timeout)
  }, [pulse, finish, reduced])
  useEffect(() => {
    if (!pulse || reduced || !finish) {
      clock.current = timeline()
      return
    }
    const advance = clock.current
    let frame: number
    let last = performance.now()
    function step(now: number) {
      // A suspended window must not skip an entire action on resume.
      const dt = Math.max(0, Math.min(0.06, (now - last) / 1000))
      last = now
      const state = advance(pulse, dt)
      if (state.completed === clickCount) {
        setMotion(state)
        finish?.(0)
        return
      }
      setMotion(state)
      if (!state.resting) frame = requestAnimationFrame(step)
    }
    setMotion(advance(pulse, 0))
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [pulse, finish, reduced])
  if (!active || reduced || !motion || motion.completed === clickCount)
    return (
      <g
        className={motion === null ? 'portrait' : 'portrait settled'}
        transform="translate(10 17) scale(.93)"
      >
        {children}
      </g>
    )
  return <Frame motion={motion}>{children}</Frame>
}
