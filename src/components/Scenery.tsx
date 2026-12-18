import { useId } from 'react'
export function Scenery() {
  const id = 's' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg aria-hidden="true" className="scenery" viewBox="0 0 580 310" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#0d6655" />
          <stop offset="1" stopColor="#043d34" />
        </linearGradient>
        <radialGradient id={id + 'sun'}>
          <stop stopColor="#ffe4a0" />
          <stop offset="1" stopColor="#d7a949" />
        </radialGradient>
      </defs>
      <path fill={'url(#' + id + ')'} d="M0 0h580v310H0z" />
      {[70, 83, 98, 118, 144].map((r) => (
        <circle key={r} cx="105" cy="161" r={r} stroke="#f8dfa0" fill="none" opacity=".19" />
      ))}
      <circle cx="105" cy="161" r="56" fill={'url(#' + id + 'sun)'} />
      {[
        'M0 219Q85 115 193 202T406 185T580 152',
        'M0 176Q126 256 260 195T580 217',
        'M0 226Q117 157 270 237T580 190',
        'M0 285Q148 215 322 252T580 242',
      ].map((d, i) => (
        <g key={d}>
          <path d={d + 'V320H0Z'} fill={['#418475', '#176958', '#095448', '#053930'][i]} />
          {Array.from({ length: 16 }, (_, j) => (
            <path
              key={j}
              d={d}
              transform={'translate(0 ' + j * 4 + ')'}
              fill="none"
              stroke={j === 0 ? '#f8d77e' : '#d7e9be'}
              opacity={j === 0 ? 0.85 : 0.22}
              strokeWidth={j === 0 ? 1.3 : 0.7}
            />
          ))}
        </g>
      ))}
    </svg>
  )
}
