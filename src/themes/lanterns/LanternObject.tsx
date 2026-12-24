import { Star } from 'lucide-react'
import { getSenderLabel, lanternVariantStop } from '../../data/catalog'
import type { ObjectProps, SignalValue } from '../../types/trove'
import { createSignal, FULL_SIGNAL, useSignalNumber } from '../../utils/sound'
import { OpenLetter } from './OpenLetter'

type StopVariant = 1 | 2 | 3 | 4
const PANELS = 9
const ZERO_SIGNAL = createSignal(0)

export function MiniLantern({
  variant = 1,
  unlit = false,
}: {
  variant?: StopVariant
  unlit?: boolean
}) {
  return (
    <svg viewBox="0 0 100 130" className="w-full overflow-visible" aria-hidden="true">
      {!unlit && (
        <ellipse
          cx="50"
          cy="60"
          rx="54"
          ry="58"
          fill={`var(--color-ln-${variant}-lit)`}
          opacity="0.22"
        />
      )}
      <path d="M34 10 L37 4 H63 L66 10 Z" className="fill-ln-ink" />
      <rect
        x="12"
        y="10"
        width="76"
        height="96"
        rx="28"
        fill={unlit ? '#153a3c' : `var(--color-ln-${variant}-lit)`}
        stroke={unlit ? '#24645c' : `var(--color-ln-${variant}-edge)`}
        strokeWidth="2.2"
      />
      {!unlit && (
        <ellipse
          cx="50"
          cy="58"
          rx="24"
          ry="34"
          fill={`var(--color-ln-${variant}-core)`}
          opacity="0.88"
        />
      )}
      <path d="M36 106 L39 112 H61 L64 106 Z" className="fill-ln-ink" />
    </svg>
  )
}

export type LanternObjectProps = ObjectProps & {
  spread?: SignalValue
  isOwner?: boolean
  onRevealClue?: () => void
  revealBylineHint?: boolean
}

/** Nine ribbed paper panels driven at 60fps by `u` (0 = flat slip, 1 = puffed glowing lantern) and `spread` (0 = silhouette, 1 = wide-open reader). */
export function LanternObject({
  message,
  u,
  open = false,
  favourite,
  spread,
  isOwner = false,
  onRevealClue,
  revealBylineHint = false,
}: LanternObjectProps) {
  const val = useSignalNumber(u)
  const spreadVal = useSignalNumber(spread ?? (open ? FULL_SIGNAL : ZERO_SIGNAL))
  const stop = lanternVariantStop(message.variant)
  const fittingsOpacity = val <= 0.45 ? 0 : Math.min(1, (val - 0.45) / 0.45)
  const wide = open ? (spread ? spreadVal : 1) : 0

  return (
    <div className="absolute inset-0">
      <svg
        className="absolute inset-0 size-full overflow-visible"
        viewBox="0 0 100 130"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g style={{ opacity: fittingsOpacity }}>
          <g className={`ln-glow-${stop}`}>
            {HALO[stop].map(([scale, opacity]) => (
              <Halo key={scale} variant={stop} scale={scale} opacity={opacity} wide={wide} />
            ))}
          </g>
          <path d="M50 0 V4" className="stroke-ln-cream" strokeWidth="1" />
          <path d="M34 9 L37 3.5 H63 L66 9 Z" className="fill-ln-ink" />
          <path d="M36 108 L39 114 H61 L64 108 Z" className="fill-ln-ink" />
          {!open && (
            <path
              d="M50 114 V121 M47 121 H53 L54.5 131 H45.5 Z"
              className="fill-ln-1-mid stroke-ln-1-edge"
              strokeWidth="0.8"
            />
          )}
        </g>

        {Array.from({ length: PANELS }, (_, i) => {
          const lit = open ? ['mid', 'lit', 'core', 'core'] : ['edge', 'mid', 'lit', 'core']
          const tone = toneAt((i + 0.5) / PANELS, open)
          return (
            <g key={i}>
              <path
                d={panelPath(i, stop, val, wide, 1)}
                fill={`var(--color-ln-${stop}-${lit[Math.max(0, tone - 1)]})`}
                stroke={`var(--color-ln-${stop}-edge)`}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={panelPath(i, stop, val, wide, open ? 0.94 : 0.74)}
                fill={`var(--color-ln-${stop}-${lit[tone]})`}
              />
            </g>
          )
        })}
      </svg>

      {open ? (
        <OpenLetter
          message={message}
          u={u}
          isOwner={isOwner}
          onRevealClue={onRevealClue}
        />
      ) : (
        <span
          style={{ opacity: fittingsOpacity }}
          className="absolute left-1/2 top-[95%] flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-[3px_5px_2px_4px] bg-ln-cream px-2 py-1 font-ln text-[14px] font-bold leading-none text-ln-ink sm:text-[15px]"
        >
          <span className="-mb-0.5 max-w-[7.75rem] truncate pb-0.5">
            {getSenderLabel(message, 'Unsigned', revealBylineHint)}
          </span>
          {(favourite || message.keptClose) && (
            <Star aria-label="Kept close" className="size-3 shrink-0 fill-current" />
          )}
        </span>
      )}
    </div>
  )
}

function Halo({
  variant,
  scale,
  opacity,
  wide,
}: {
  variant: StopVariant
  scale: number
  opacity: number
  wide: number
}) {
  const left: string[] = []
  const right: string[] = []
  for (let i = 0; i <= 12; i++) {
    const v = i / 12
    const r = 46 * radius(variant, v, wide) * scale
    const y = 59 + (v - 0.5) * 100 * scale
    right.push(`${(50 + r).toFixed(1)} ${y.toFixed(1)}`)
    left.unshift(`${(50 - r).toFixed(1)} ${y.toFixed(1)}`)
  }
  return (
    <path
      d={`M${[...right, ...left].join(' L')} Z`}
      fill={`var(--color-ln-${variant}-lit)`}
      stroke={`var(--color-ln-${variant}-lit)`}
      strokeWidth="14"
      strokeLinejoin="round"
      opacity={opacity}
    />
  )
}

const HALO: Record<StopVariant, [number, number][]> = {
  1: [
    [1.34, 0.12],
    [1.12, 0.2],
  ],
  2: [[1.1, 0.18]],
  3: [
    [1.24, 0.12],
    [1.06, 0.24],
  ],
  4: [
    [1.6, 0.09],
    [1.32, 0.12],
    [1.1, 0.2],
  ],
}

function radius(variant: StopVariant, v: number, wide: number) {
  const arc = Math.sin(Math.PI * v)
  const own = {
    1: 0.5 + 0.5 * Math.pow(arc, 0.75),
    2: 0.62 + 0.14 * arc,
    3: Math.min(1, 0.48 + 1.75 * Math.min(v, 1 - v)),
    4: 0.42 + 0.58 * Math.sin(Math.PI * Math.pow(v, 1.55)),
  }[variant]
  return own + (0.94 + 0.08 * arc - own) * wide
}

function toneAt(v: number, open: boolean) {
  const far = Math.abs(v - (open ? 0.5 : 0.62))
  if (open) return far > 0.42 ? 1 : 2
  return far < 0.12 ? 3 : far < 0.3 ? 2 : 1
}

function panelPath(i: number, variant: StopVariant, u: number, wide: number, inset: number) {
  const top = 9 * u
  const bottom = 130 - 21 * u
  const v0 = i / PANELS
  const v1 = (i + 1) / PANELS
  const half = (v: number) => (50 + (46 * radius(variant, v, wide) - 50) * u) * inset
  const y0 = top + (bottom - top) * v0
  const y1 = top + (bottom - top) * v1
  const sag0 = (v0 - 0.4) * 13 * u * (1 - wide * 0.7)
  const sag1 = (v1 - 0.4) * 13 * u * (1 - wide * 0.7)
  const a = half(v0)
  const b = half(v1)
  const puff = Math.max(a, b) + 1.6 * u * inset
  const mid = (y0 + y1) / 2
  const n = (value: number) => value.toFixed(2)
  return `M${n(50 - a)} ${n(y0)} Q50 ${n(y0 + sag0)} ${n(50 + a)} ${n(y0)} Q${n(50 + puff)} ${n(mid)} ${n(50 + b)} ${n(y1)} Q50 ${n(y1 + sag1)} ${n(50 - b)} ${n(y1)} Q${n(50 - puff)} ${n(mid)} ${n(50 - a)} ${n(y0)} Z`
}
