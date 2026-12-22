import { useId, useMemo } from 'react'
import { QrCodeDataType, type encode } from 'uqr'
import { useTranslation } from '../i18n'

type Code = ReturnType<typeof encode>

// Join adjacent dark cells along their axes. Keep timing and alignment marks solid.
function paths({ data, types, size }: Code) {
  let strokes = '',
    marks = '',
    seeds = ''
  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) {
      if (!data[y][x]) continue
      const kind = types[y][x]
      if (kind === QrCodeDataType.Position) continue
      if (kind !== QrCodeDataType.Data) {
        marks += `M${x} ${y}h1v1h-1z`
        continue
      }
      const start = `M${x + 0.5} ${y + 0.5}`
      // Fill the pinhole where four rounded strokes meet.
      if (data[y][x + 1] && data[y + 1][x] && data[y + 1][x + 1]) {
        marks += `M${x + 0.8} ${y + 0.8}h.4v.4h-.4z`
      }
      if (data[y][x + 1]) strokes += start + 'h1'
      if (data[y + 1][x]) strokes += start + 'v1'
      if (data[y][x - 1] && types[y][x - 1] !== kind) strokes += start + 'h-1'
      if (data[y - 1][x] && types[y - 1][x] !== kind) strokes += start + 'v-1'
      if (!data[y][x + 1] && !data[y + 1][x] && !data[y][x - 1] && !data[y - 1][x]) {
        seeds += `M${x + 0.04} ${y + 0.96}v-.41q0-.51 .51-.51h.41v.41q0 .51-.51 .51z`
      }
    }
  }
  return { strokes, marks, seeds }
}

// Each eye retains the 1:1:3:1:1 cross section through its centre.
function Eye({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g className="qrEye" transform={`translate(${x} ${y}) rotate(${angle} 3.5 3.5)`}>
      <path
        fillRule="evenodd"
        d="M0 0H4.5Q7 0 7 2.5V7H2.5Q0 7 0 4.5ZM1 1H4.5Q6 1 6 2.5V6H2.5Q1 6 1 4.5Z"
      />
      <path d="M2 2H3.75Q5 2 5 3.25V5H3.25Q2 5 2 3.75Z" fill="#7431c9" />
    </g>
  )
}

function Shuriken({ size }: { size: number }) {
  const edge = 'M0 -7 Q.85 -.85 7 0 Q.85 .85 0 7 Q-.85 .85 -7 0 Q-.85 -.85 0 -7Z'
  return (
    <g transform={`translate(${size / 2} ${size / 2}) scale(${Math.min(size / 64, 1.1)})`}>
      <g className="qrShuriken">
        <g transform="rotate(-22)">
          <path d={edge} fill="#241345" stroke="#fffcfa" strokeWidth="2.3" strokeLinejoin="round" />
          <path d={edge} fill="#29154e" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <path d="M0 -6.6Q.74 -2.86 2.22 -2.22L0 0Z" fill="#8653eb" />
              <path d="M0 -6.6Q-.98 -2.6 -2.22 -2.22L0 0Z" fill="#452185" />
              <path d="M0 -6.6Q.69 -3.33 2.22 -2.22L.49 -2.55Z" fill="#d0bbff" />
            </g>
          ))}
        </g>
        {/* The hub echoes the dark/light/dark rings of the central alignment mark. */}
        <circle r="2.45" fill="#241345" />
        <circle r="1.55" fill="#ffdf87" />
        <circle r="1.15" fill="#fffaf2" />
        <circle r=".53" fill="#29154e" />
      </g>
    </g>
  )
}

export function RoomCode({ code }: { code: Code }) {
  const t = useTranslation()
  const id = useId()
  const { strokes, marks, seeds } = useMemo(() => paths(code), [code])
  const { size } = code
  const ink = `url(#${id})`
  return (
    <svg
      role="img"
      aria-label={t('QR de la sala')}
      className="scanCode"
      viewBox={`0 0 ${size} ${size}`}
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={size} y2={size}>
          <stop stopColor="#31115f" />
          <stop offset=".52" stopColor="#7330ce" />
          <stop offset="1" stopColor="#341072" />
        </linearGradient>
      </defs>
      <path d={strokes} stroke={ink} strokeWidth=".93" strokeLinecap="round" fill="none" />
      <path d={seeds} fill={ink} />
      <path d={marks} fill={ink} stroke={ink} strokeWidth=".05" />
      <g fill="#2d1459">
        <Eye x={4} y={4} angle={0} />
        <Eye x={size - 11} y={4} angle={90} />
        <Eye x={4} y={size - 11} angle={-90} />
      </g>
      <Shuriken size={size} />
    </svg>
  )
}
