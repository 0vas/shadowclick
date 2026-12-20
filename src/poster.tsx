import { NinjaSequence } from './ninja'
import { useTranslation } from './i18n'
export function Crest() {
  return (
    <svg className="crest" aria-hidden="true" viewBox="-24 -24 48 48" fill="currentColor">
      <circle r="22" fill="none" stroke="currentColor" strokeWidth="2" />
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 72 + ')'}
          d="M0-4C-10-7-12-18-4-19L0-16 4-19C12-18 10-7 0-4L1-13Z"
        />
      ))}
      <circle r="3" />
    </svg>
  )
}

// Flat layers keep the silhouette sharp at small sizes.
function Ninja() {
  return (
    <g className="ninja" fill="#171127">
      <g className="ribbons">
        <path d="M170 135C221 154 209 103 246 93Q278 84 303 52L294 91Q283 109 253 110C217 114 234 162 169 151Z" />
        <path
          fill="#392161"
          d="M189 146C220 150 218 117 244 105Q268 99 293 78L287 94C263 111 245 101 233 122Q218 152 189 146Z"
        />
        <path d="M181 128Q216 128 229 157C247 191 272 161 300 188L295 211C263 184 249 219 214 172Q200 152 177 151Z" />
        <path
          fill="#9661ef"
          d="M190 139Q216 132 234 171C247 195 278 170 298 195Q280 183 263 190C222 204 229 147 190 139Z"
        />
      </g>
      <g className="shoulders">
        <path d="M109 160L94 187 57 201Q41 207 33 226H254Q246 204 225 199L193 187 179 159Z" />
        <path
          fill="#402867"
          d="M39 225L55 208 102 189 116 202 85 225M178 190L225 204 239 224 191 223Z"
        />
        <path
          fill="#8350c6"
          d="M49 217L57 208 101 191 82 205 66 206ZM236 216L210 208 191 193 224 206Z"
        />
        <path d="M57 226L84 207 94 203 74 226M205 226L191 201 208 209 223 226" />
      </g>
      <g className="facePlane">
        <path
          fill="#25173e"
          stroke="#140f24"
          strokeWidth="4"
          d="M101 161L98 137Q96 102 119 91Q140 82 163 89Q188 97 190 133L185 169 174 193 138 208 109 187Z"
        />
        <path
          fill="#50307d"
          d="M100 134Q99 89 141 89L157 90 135 95 126 105 150 98 130 111 112 123Z"
        />
        <path fill="#9364de" d="M103 119Q115 86 146 90L126 95 117 104 122 103Z" />
        <path d="M141 110L169 96 159 106 178 106 172 110 186 116 189 142 101 142 102 126Z" />
        <path fill="#171127" d="M96 124Q138 103 191 119L194 135 184 151 100 146 94 136Z" />
        <path fill="#6731c5" d="M96 124Q143 105 191 119L191 132Q155 124 99 138Z" />
        <path fill="#ad7eff" d="M97 124Q147 105 191 119L165 116 143 118 118 125 129 120 98 131Z" />
        <path
          fill="#48209b"
          d="M105 135Q128 121 167 121L157 124 187 125 191 133Q150 122 105 135Z"
        />
        <path fill="#faf3e9" d="M138 113L154 120 146 123 143 130Z" />
        <g className="gaze">
          <path fill="#f0b181" d="M111 144L133 137 173 135 178 146 168 161 145 158 120 164Z" />
          <path
            fill="#a86163"
            d="M114 145L138 140 166 136 146 149 141 154 131 149 124 155ZM149 153L172 142 166 155Z"
          />
          <path d="M108 139L119 143 141 151 140 155 117 148ZM146 151L162 140 181 134 173 142 148 155Z" />
          <path
            fill="#fff5dc"
            d="M119 148L137 155Q124 158 119 148M151 153L171 143Q168 154 151 153Z"
          />
          <path d="M125 149Q127 159 132 152ZM157 149Q164 157 165 145Z" />
        </g>
        <path d="M105 152L123 160 145 152 168 157 183 145 179 178 150 201 123 190 108 176Z" />
        <path
          fill="#412967"
          d="M118 163L145 154 163 159 143 159 126 167 144 168 161 175 140 172 121 175 147 192 114 180Z"
        />
        <path fill="#7941be" d="M119 163L145 155 130 163Z" />
      </g>
      <path d="M101 157Q113 187 175 192L200 169 204 193 175 222 157 231 111 225 83 184Z" />
      <path fill="#553290" d="M97 165Q120 190 167 194L112 200 90 183Z" />
      <path fill="#975bea" d="M88 179L101 165Q117 188 162 193L133 192 101 174Z" />
      <path fill="#331f56" d="M89 187L144 206 173 223 139 211 111 211Z" />
      <path
        fill="#5c2ea8"
        d="M109 216C138 197 176 188 194 161L202 176Q180 205 136 216L117 225H98Z"
      />
      <path fill="#ab75ff" d="M141 200Q184 182 194 161L197 169 186 181Z" />
      <path fill="#392258" d="M140 224Q179 207 202 184L195 201 171 222 182 210 158 224Z" />
    </g>
  )
}
export function Wordmark({ pulse = 0, finish }: { pulse?: number; finish?: (n: number) => void }) {
  const t = useTranslation()
  return (
    <div className="art" aria-hidden="true">
      <svg className="wordmark" viewBox="0 0 288 224">
        <path
          className="rules"
          stroke="currentColor"
          strokeOpacity=".6"
          strokeWidth=".7"
          d="M19 0V224M269 0V224"
        />
        <g className="margins" fill="currentColor" textAnchor="middle">
          <text transform="translate(12 112)rotate(-90)">SHADOWCLICK　 /　 01</text>
          <text transform="translate(276 42)rotate(90)">{t('REMOTO')}</text>
        </g>
        <g fill="currentColor" className="title">
          <text x="27" y="67" textLength="234" lengthAdjust="spacingAndGlyphs">
            SHADOW
          </text>
          <text x="29" y="129" textLength="230" lengthAdjust="spacingAndGlyphs">
            CLICK
          </text>
        </g>
        <NinjaSequence pulse={pulse} finish={finish}>
          <Ninja />
        </NinjaSequence>
        <g className="petals">
          {[
            [40, 174, 31],
            [245, 202, -26],
            [208, 27, 68],
            [80, 151, 5],
            [33, 46, 24],
            [232, 133, -34],
            [70, 196, 75],
          ].map(([x, y, a], i) => (
            <g key={i} transform={'translate(' + x + ' ' + y + ') rotate(' + a + ')'}>
              <path d="M0 8Q-9-2-3-9L0-6 2-9Q9-3 0 8" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}
