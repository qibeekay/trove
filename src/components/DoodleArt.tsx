import type { DoodleId } from '../types/trove'

interface DoodleArtProps {
  doodle?: DoodleId
  stroke?: string
  className?: string
}

export function DoodleArt({
  doodle = 'arc',
  stroke = 'currentColor',
  className = 'w-full h-full',
}: DoodleArtProps) {
  switch (doodle) {
    case 'arc':
      return (
        <svg viewBox="0 0 240 190" fill="none" className={className} aria-hidden="true">
          <ellipse cx="46" cy="48" rx="34" ry="18" transform="rotate(-18 46 48)" fill={stroke} />
          <ellipse cx="46" cy="48" rx="18" ry="8" transform="rotate(-18 46 48)" fill="#fff" />
          <circle cx="46" cy="48" r="5" fill={stroke} />
          <path d="M78 46 C 128 34, 152 54, 168 88" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M90 60 C 128 52, 146 66, 158 92" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="164" cy="94" r="10" fill={stroke} />
          <path d="M158 188 L184 128 C196 122, 224 134, 232 146 L216 188" stroke={stroke} strokeWidth="3" />
          <ellipse cx="207" cy="138" rx="22" ry="10" transform="rotate(26 207 138)" fill="#fff" stroke={stroke} strokeWidth="3" />
        </svg>
      )

    case 'bounce':
      return (
        <svg viewBox="0 0 240 190" fill="none" className={className} aria-hidden="true">
          <path d="M52 2 V26 M96 2 V26" stroke={stroke} strokeWidth="3" />
          <ellipse cx="74" cy="26" rx="24" ry="8" stroke={stroke} strokeWidth="3" />
          <path d="M72 30 C 70 72, 128 124, 224 142" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <line x1="68" y1="90" x2="108" y2="86" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
          <circle cx="84" cy="74" r="11" fill={stroke} />
          <line x1="112" y1="126" x2="152" y2="122" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
          <circle cx="130" cy="110" r="11" stroke={stroke} strokeWidth="3" />
          <line x1="158" y1="154" x2="198" y2="152" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
          <circle cx="176" cy="138" r="11" stroke={stroke} strokeWidth="3" />
        </svg>
      )

    case 'spiral':
      return (
        <svg viewBox="0 0 240 190" fill="none" className={className} aria-hidden="true">
          <path
            d="M118 4 C 108 18, 92 28, 100 44 C 118 68, 178 46, 172 68 C 166 88, 72 86, 78 62 C 84 40, 178 48, 174 86 C 170 116, 82 118, 86 94 C 90 72, 168 82, 164 118 C 160 144, 96 144, 98 124 C 100 106, 146 112, 144 138 C 142 156, 128 162, 124 166"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <ellipse cx="122" cy="170" rx="34" ry="11" stroke={stroke} strokeWidth="3" />
          <ellipse cx="122" cy="170" rx="22" ry="6.5" stroke={stroke} strokeWidth="2.4" />
          <ellipse cx="122" cy="170" rx="9" ry="3" fill={stroke} />
        </svg>
      )

    case 'lantern':
      return (
        <svg viewBox="0 0 240 190" fill="none" className={className} aria-hidden="true">
          <line x1="120" y1="6" x2="120" y2="30" stroke={stroke} strokeWidth="3" />
          <rect x="98" y="30" width="44" height="10" rx="3" fill={stroke} />
          <ellipse cx="120" cy="88" rx="56" ry="48" stroke={stroke} strokeWidth="3.2" />
          <ellipse cx="120" cy="88" rx="32" ry="48" stroke={stroke} strokeWidth="2.4" />
          <line x1="120" y1="40" x2="120" y2="136" stroke={stroke} strokeWidth="2.4" />
          <rect x="102" y="136" width="36" height="8" rx="3" fill={stroke} />
          <path d="M120 144 L120 176 M112 144 L108 170 M128 144 L132 170" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )

    case 'reel':
      return (
        <svg viewBox="0 0 240 190" fill="none" className={className} aria-hidden="true">
          <rect x="30" y="34" width="180" height="114" rx="14" stroke={stroke} strokeWidth="3.2" />
          <rect x="44" y="48" width="152" height="58" rx="8" stroke={stroke} strokeWidth="2.4" />
          <circle cx="88" cy="77" r="18" stroke={stroke} strokeWidth="3" />
          <circle cx="88" cy="77" r="6" fill={stroke} />
          <circle cx="152" cy="77" r="18" stroke={stroke} strokeWidth="3" />
          <circle cx="152" cy="77" r="6" fill={stroke} />
          <line x1="106" y1="77" x2="134" y2="77" stroke={stroke} strokeWidth="2.6" />
          <path d="M62 148 L74 124 H166 L178 148" stroke={stroke} strokeWidth="2.8" />
        </svg>
      )

    case 'burst':
    default:
      return (
        <svg viewBox="0 0 240 190" fill="none" className={className} aria-hidden="true">
          <path
            d="M120 18 V164 M46 91 H194 M68 39 L172 143 M172 39 L68 143"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="120" cy="91" r="22" fill={stroke} />
          <circle cx="120" cy="91" r="9" fill="#fff" />
        </svg>
      )
  }
}
