// The four straight points share an axis through the open centre.
// Only the outer group rotates, preserving the face-on silhouette.
export function Shuriken() {
  return (
    <>
      <path
        fill="#211337"
        stroke="#cfacff"
        strokeWidth=".55"
        strokeLinejoin="round"
        fillRule="evenodd"
        d="M0-19 Q3-5 6-5 Q10-2 19 0 Q5 3 5 6 Q2 10 0 19 Q-3 5-6 5 Q-10 2-19 0 Q-5-3-5-6 Q-2-10 0-19Z M-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z"
      />
      {[0, 90, 180, 270].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path fill="#fff6df" d="M0-17Q-1-9-5-5L-1-6Z" />
          <path fill="#7751c5" d="M0-17Q1-7 5-5L1-4 0-6Z" />
          <path fill="#b99cff" d="M-5-5L-2-6 0-14 0-5Z" />
        </g>
      ))}
      <circle r="3.6" fill="none" stroke="#8958e7" strokeWidth="1.7" />
      <circle r="2.4" fill="none" stroke="#ffe0af" strokeWidth=".65" />
    </>
  )
}

export function Steel() {
  return (
    <defs>
      <linearGradient id="steel" x2="1" y2=".24">
        <stop stopColor="#161830" />
        <stop offset=".22" stopColor="#515977" />
        <stop offset=".39" stopColor="#bcc2df" />
        <stop offset=".44" stopColor="#fffde9" />
        <stop offset=".47" stopColor="#868faa" />
        <stop offset=".6" stopColor="#414458" />
        <stop offset=".84" stopColor="#1b1a32" />
        <stop offset="1" stopColor="#9990c4" />
      </linearGradient>
      <linearGradient id="edge" x2="1" y2=".05">
        <stop stopColor="#c5bcff" />
        <stop offset=".3" stopColor="#fffdfa" />
        <stop offset=".53" stopColor="#898fb4" />
        <stop offset=".75" stopColor="#fff6d6" />
        <stop offset="1" stopColor="#c9b6fa" />
      </linearGradient>
      <linearGradient id="gunmetal" x2=".85" y2=".4">
        <stop stopColor="#0a0e1d" />
        <stop offset=".51" stopColor="#3b405d" />
        <stop offset=".58" stopColor="#202339" />
        <stop offset="1" stopColor="#0e091a" />
      </linearGradient>
    </defs>
  )
}

function Glint({ light }: { light: number }) {
  return (
    <path
      fill="#fffbea"
      transform={`scale(${light})`}
      d="M-6 0Q0-.2 0-3Q.2-.2 7 0Q0 .2 0 3Q-.1 .1-6 0"
    />
  )
}

// Spin on the horizontal XZ plane. The leading edge grows in perspective,
// independently of the far point and the central bore.
export function FlyingStar({ spin }: { spin: number }) {
  const arms = [0, 1, 2, 3].map((i) => {
    const a = spin + (i * Math.PI) / 2
    const sin = Math.sin(a),
      cos = Math.cos(a)
    function project(w: number, r: number) {
      const z = cos * r - sin * w
      const k = 1 / (1 - z * 0.011)
      return [k * (sin * r + cos * w), k * 0.205 * z].join(' ')
    }
    return { project, cos }
  })
  function outline(radius: number, waist: number) {
    return (
      'M' +
      arms[0].project(0, radius) +
      arms
        .map(
          ({ project }, i) =>
            'Q' + project(waist, waist) + ' ' + arms[(i + 1) % 4].project(0, radius),
        )
        .join('') +
      'Z'
    )
  }
  const shape = outline(21, 1.9)
  return (
    <g strokeLinejoin="round">
      <path
        d={shape}
        transform="translate(0 1.05)"
        stroke="#100f20"
        strokeWidth=".85"
        fill="#19172a"
      />
      <path
        d={shape}
        transform="translate(0 .65)"
        stroke="url(#steel)"
        strokeWidth=".55"
        fill="#212538"
      />
      <path d={shape} stroke="#151428" strokeWidth=".25" fill="url(#edge)" />
      <path d={outline(19, 0.25)} fill="url(#gunmetal)" />
      {arms.map(({ project, cos }, i) => (
        <g key={i}>
          <path
            d={`M${project(0, 19.4)} Q${project(1, 10)} ${project(4, 4)} L${project(0, 3)}Z`}
            fill="url(#steel)"
          />
          <path
            d={`M${project(0, 20)} Q${project(-1, 10)} ${project(-5.4, 5.4)} L${project(-3, 6)}Z`}
            fill="#f2eeff"
            opacity=".76"
          />
          <g transform={'translate(' + project(0, 21) + ')'}>
            <Glint light={Math.max(0, cos) ** 20} />
          </g>
        </g>
      ))}
      <ellipse rx="3.7" ry=".85" fill="#090817" stroke="url(#edge)" strokeWidth=".34" />
      <path d="M-2.8 .15Q0-.45 2.8 .15Q0-1.1-2.8 .15" fill="#9193b5" />
    </g>
  )
}

// The tip sits at the origin, nearest the viewer. As it approaches,
// the ring and the wrapped tang grow more slowly than the bevels.
export function Kunai({
  light,
  depth,
  bearing,
  roll,
}: {
  light: number
  depth: number
  bearing: number
  roll: number
}) {
  // Roll the cutting edges around the shaft. The two facets present
  // different widths to the camera, but meet at the same fixed point.
  const twist = (roll * Math.PI) / 180
  const width = 7.4 * Math.cos(twist)
  const tilt = 5.2 * Math.sin(twist)
  const ridge = 2.8 * Math.sin(twist)
  const left = `${-width} ${-9 - tilt}`,
    right = `${width} ${-9 + tilt}`
  const mid = `${ridge} -10.8`

  const handle = 1 / (1 + 0.21 * depth)
  const shoulder = 1 / (1 + 0.049 * depth)
  return (
    <g strokeLinejoin="round" transform={`rotate(${bearing})`}>
      <g transform={`translate(0 ${-13 * shoulder}) scale(${handle})`}>
        <ellipse cy="-10.6" rx="4.5" ry="2.45" stroke="#151226" strokeWidth="2.7" fill="none" />
        <ellipse cy="-11" rx="4.5" ry="2.45" stroke="url(#steel)" strokeWidth="1.4" fill="none" />
        <path d="M-1.9-8H1.9L2.6 1H-2.6Z" stroke="#100f20" strokeWidth=".8" fill="#3b2b46" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(0 ${-8 + i * 1.65})`}>
            <path d="M-1.8 0Q0 1.4 1.9 1.3" stroke="#bf959b" fill="none" strokeWidth=".64" />
            <path d="M-1.8 .55Q0 2 1.9 2" stroke="#0e0d20" fill="none" strokeWidth=".6" />
          </g>
        ))}
        <ellipse cy="-1" rx="4.1" ry="1.4" fill="#c48e5c" stroke="#211627" strokeWidth=".9" />
      </g>
      <g transform={`scale(${shoulder})`}>
        <path
          d={`M0 0L${left} 0-14 ${right}Z`}
          stroke="#110e22"
          strokeWidth="1.1"
          fill="url(#edge)"
        />
        <path d={`M0 0L${left} ${mid}Z`} fill="url(#steel)" />
        <path d={`M0 0L${right} ${mid}Z`} fill="url(#gunmetal)" />
        <path d={`M${left} 0-14 ${mid}Z`} fill="#29283c" />
        <path d={`M${right} 0-14 ${mid}Z`} fill="url(#steel)" />
        <path
          d={`M${left} L${-width + 1.9} ${-8.9 - tilt} 0 0Z M0 0L${mid} ${ridge + 0.45} -10Z`}
          fill="#fff7e6"
        />
        <path d={`M${right} L${width - 1.3} ${-8.8 + tilt} 0 0Z`} fill="#aaa9cb" />
        <path d={`M${left} 0-14 ${right}`} fill="none" stroke="url(#edge)" strokeWidth=".39" />
      </g>
      <Glint light={light} />
    </g>
  )
}
