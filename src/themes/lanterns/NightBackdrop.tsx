import { lanternVariantStop } from '../../data/catalog'
import { WorldMark } from '../../stage/WorldMark'
import type { Phase, StageProps, TroveMessage, WorldId } from '../../types/trove'

export interface LanternPlace {
  at: string
  shine: string
  depth: number
  tilt: number
  sway: number
}

/** Exact Folder A full-bleed floating lantern placements + water reflection columns */
export const HOME_PLACES: LanternPlace[] = [
  {
    at: 'left-[5%] top-[40.5%] w-[112px] z-[3] md:w-[150px] max-lg:[@media(max-height:740px)]:w-[96px] lg:left-[46%] lg:top-[43%] lg:w-[176px]',
    shine: 'left-[5%] w-[112px] md:w-[150px] lg:left-[46%] lg:w-[176px]',
    depth: 90,
    tilt: -3,
    sway: 8,
  },
  {
    at: 'left-[41%] top-[30.5%] w-[80px] z-[2] md:w-[116px] lg:left-[62%] lg:top-[20%] lg:w-[124px]',
    shine: 'left-[41%] w-[80px] md:w-[116px] lg:left-[62%] lg:w-[124px]',
    depth: 50,
    tilt: 2,
    sway: 10,
  },
  {
    at: 'left-[63%] top-[44%] w-[120px] z-[3] md:w-[172px] max-lg:[@media(max-height:740px)]:w-[104px] lg:left-[73%] lg:top-[33%] lg:w-[226px]',
    shine: 'left-[63%] w-[120px] md:w-[172px] lg:left-[73%] lg:w-[226px]',
    depth: 110,
    tilt: 3,
    sway: 9,
  },
  {
    at: 'left-[74%] top-[27.5%] w-[72px] z-[2] md:w-[100px] lg:left-[86%] lg:top-[11%] lg:w-[104px]',
    shine: 'left-[74%] w-[72px] md:w-[100px] lg:left-[86%] lg:w-[104px]',
    depth: 44,
    tilt: -2,
    sway: 11,
  },
  {
    at: 'left-[14%] top-[29%] w-[56px] z-[1] lg:left-[52%] lg:top-[14%] lg:w-[78px]',
    shine: 'left-[14%] w-[56px] lg:left-[52%] lg:w-[78px]',
    depth: 26,
    tilt: 3,
    sway: 12,
  },
  {
    at: 'left-[43%] top-[51%] w-[58px] z-[1] lg:left-[64%] lg:top-[52%] lg:w-[82px]',
    shine: 'left-[43%] w-[58px] lg:left-[64%] lg:w-[82px]',
    depth: 30,
    tilt: -3,
    sway: 13,
  },
]

/** 8 balanced river-sky placements for Owner Inbox (all above the 32% water horizon, each casting an aligned reflection below) */
export const INBOX_PLACES: LanternPlace[] = [
  {
    at: 'left-[8%] top-[29%] w-[94px] z-[3] sm:w-[122px] lg:left-[10%] lg:top-[28%] lg:w-[138px]',
    shine: 'left-[8%] w-[94px] sm:w-[122px] lg:left-[10%] lg:w-[138px]',
    depth: 76,
    tilt: -3,
    sway: 8.4,
  },
  {
    at: 'left-[39%] top-[12%] w-[78px] z-[2] sm:w-[102px] lg:left-[34%] lg:top-[11%] lg:w-[114px]',
    shine: 'left-[39%] w-[78px] sm:w-[102px] lg:left-[34%] lg:w-[114px]',
    depth: 48,
    tilt: 2,
    sway: 10,
  },
  {
    at: 'left-[67%] top-[26%] w-[100px] z-[3] sm:w-[128px] lg:left-[61%] lg:top-[24%] lg:w-[148px]',
    shine: 'left-[67%] w-[100px] sm:w-[128px] lg:left-[61%] lg:w-[148px]',
    depth: 92,
    tilt: 3,
    sway: 9.1,
  },
  {
    at: 'left-[77%] top-[9%] w-[68px] z-[2] sm:w-[90px] lg:left-[83%] lg:top-[10%] lg:w-[104px]',
    shine: 'left-[77%] w-[68px] sm:w-[90px] lg:left-[83%] lg:w-[104px]',
    depth: 42,
    tilt: -2,
    sway: 11,
  },
  {
    at: 'left-[22%] top-[9%] w-[66px] z-[1] sm:w-[86px] lg:left-[22%] lg:top-[9%] lg:w-[94px]',
    shine: 'left-[22%] w-[66px] sm:w-[86px] lg:left-[22%] lg:w-[94px]',
    depth: 30,
    tilt: 2.5,
    sway: 11.8,
  },
  {
    at: 'left-[45%] top-[38%] w-[82px] z-[2] sm:w-[104px] lg:left-[47%] lg:top-[36%] lg:w-[116px]',
    shine: 'left-[45%] w-[82px] sm:w-[104px] lg:left-[47%] lg:w-[116px]',
    depth: 56,
    tilt: -2.5,
    sway: 9.6,
  },
  {
    at: 'left-[25%] top-[44%] w-[70px] z-[2] sm:w-[88px] lg:left-[27%] lg:top-[43%] lg:w-[96px]',
    shine: 'left-[25%] w-[70px] sm:w-[88px] lg:left-[27%] lg:w-[96px]',
    depth: 38,
    tilt: 2,
    sway: 12.4,
  },
  {
    at: 'left-[74%] top-[43%] w-[74px] z-[2] sm:w-[92px] lg:left-[77%] lg:top-[39%] lg:w-[104px]',
    shine: 'left-[74%] w-[74px] sm:w-[92px] lg:left-[77%] lg:w-[104px]',
    depth: 52,
    tilt: -3,
    sway: 10.6,
  },
]

export const ALONE_PLACE: LanternPlace = {
  at: 'left-1/2 top-[22%] w-[138px] -translate-x-1/2 z-[3] sm:w-[168px]',
  shine: 'left-1/2 w-[138px] -translate-x-1/2 sm:w-[168px]',
  depth: 85,
  tilt: -2,
  sway: 8.5,
}

export function NightRiverScene({
  phase,
  look = 0,
  quiet = false,
  moonless = false,
  mode = 'stage',
}: {
  phase: Phase
  look?: number
  quiet?: boolean
  moonless?: boolean
  mode?: 'fixed' | 'stage'
}) {
  const gone = phase !== 'in'
  const moonX = look * 12
  const farX = look * 20
  const nearX = look * 54

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inset-0 z-0 overflow-hidden transition-opacity duration-200 ${
        mode === 'fixed' ? 'fixed' : 'absolute'
      }`}
      style={{ opacity: gone ? 0 : 1 }}
    >
      <div className="absolute inset-0 bg-ln-sky-1" />
      {BANDS.map((band) => (
        <svg
          key={band.top}
          className={`absolute inset-x-0 h-[60%] w-full ${band.top} ${band.fill}`}
          viewBox="0 0 400 200"
          preserveAspectRatio="none"
        >
          <path d={band.d} />
        </svg>
      ))}

      <svg
        className={`absolute inset-0 size-full fill-ln-mist ${quiet ? 'max-lg:hidden' : ''}`}
      >
        {STARS.filter(([x, y]) => !quiet || (y < 14 && x > 36 && x < 88)).map(([x, y, r]) => (
          <svg key={`${x}-${y}`} x={`${x}%`} y={`${y}%`} overflow="visible">
            <path
              d={`M0 ${-r} L${r * 0.22} ${-r * 0.22} L${r} 0 L${r * 0.22} ${r * 0.22} L0 ${r} L${-r * 0.22} ${r * 0.22} L${-r} 0 L${-r * 0.22} ${-r * 0.22} Z`}
            />
          </svg>
        ))}
      </svg>

      {!moonless && !quiet && (
        <div
          style={{ transform: `translate3d(${moonX}px, 0, 0)` }}
          className="absolute left-[44%] top-[49%] w-[176px] transition-transform duration-150 ease-out lg:left-[33%] lg:top-[51%] lg:w-[300px]"
        >
          <div className="aspect-square rounded-full bg-ln-moon" />
        </div>
      )}

      <div
        style={{ transform: `translate3d(${farX}px, 0, 0)` }}
        className="absolute -inset-x-10 bottom-[31.5%] h-[13%] transition-transform duration-150 ease-out"
      >
        <svg className="size-full fill-ln-hill-1" viewBox="0 0 400 100" preserveAspectRatio="none">
          <path d="M0 100 V58 L34 44 L61 52 L104 18 L128 30 L149 24 L196 64 L236 50 L262 58 L309 30 L338 42 L362 34 L400 60 V100 Z" />
        </svg>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[32%] bg-ln-water">
        <svg
          className="size-full fill-ln-water-line"
          viewBox="0 0 400 100"
          preserveAspectRatio="none"
        >
          {RIPPLES.map(([x, y, w]) => (
            <path
              key={`${x}-${y}`}
              d={`M${x} ${y} q${w / 2} -1.3 ${w} 0 q${-w / 2} 1.3 ${-w} 0`}
            />
          ))}
        </svg>
      </div>

      <div
        style={{ transform: `translate3d(${nearX}px, 0, 0)` }}
        className="absolute -inset-x-16 bottom-[30.5%] h-[7%] transition-transform duration-150 ease-out"
      >
        <svg className="size-full fill-ln-hill-2" viewBox="0 0 400 100" preserveAspectRatio="none">
          <path d="M0 100 V20 Q30 6 58 34 T118 74 Q150 96 190 88 Q240 98 270 76 T338 44 Q372 20 400 34 V100 Z" />
        </svg>
      </div>
    </div>
  )
}

export function NightBackdrop({
  phase,
  quiet = false,
}: {
  phase: Phase
  quiet?: boolean
}) {
  return <NightRiverScene phase={phase} quiet={quiet} mode="fixed" />
}

/** Shimmering colored lantern reflections on the bottom 30% river water surface */
export function Reflections({
  messages,
  places,
  shown,
  look = 0,
}: {
  messages: TroveMessage[]
  places: LanternPlace[]
  shown: boolean
  look?: number
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[30%] overflow-hidden transition-opacity duration-300"
      style={{ opacity: shown ? 1 : 0 }}
    >
      {messages.map((msg, i) => (
        <Shine
          key={msg.id}
          message={msg}
          place={places[i % places.length]}
          look={look}
        />
      ))}
    </div>
  )
}

function Shine({
  message,
  place,
  look,
}: {
  message: TroveMessage
  place: LanternPlace
  look: number
}) {
  const stop = lanternVariantStop(message.variant)
  const reach = place.depth > 80 ? 7 : place.depth > 40 ? 5 : 3
  const shiftX = look * place.depth

  return (
    <svg
      style={{
        transform: `translate3d(${shiftX}px, 0, 0)`,
        fill: `var(--color-ln-${stop}-lit)`,
      }}
      className={`absolute top-0 h-[58%] overflow-visible transition-transform duration-150 ease-out ${place.shine}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {Array.from({ length: reach }, (_, i) => {
        const w = 78 - Math.abs(i - 1.5) * 15
        const y = 6 + i * 13.5
        return (
          <path
            key={i}
            className="ln-ripple"
            style={{ animationDelay: `${-i * 0.7}s` }}
            opacity={0.72 - i * 0.09}
            d={`M${50 - w / 2 + (i % 2) * 6} ${y} q${w / 2} -7 ${w} 0 q${-w / 2} 7 ${-w} 0`}
          />
        )
      })}
    </svg>
  )
}

export function PaperBoats({
  worlds,
  active,
  onSwitch,
  onPreloadWorld,
}: Pick<StageProps, 'worlds' | 'onSwitch' | 'onPreloadWorld'> & { active: WorldId }) {
  return (
    <nav aria-label="Switch ritual theme" className="flex flex-wrap justify-center gap-2 sm:gap-4">
      {worlds.map((w, i) => {
        const current = w.id === active
        return (
          <button
            key={w.id}
            type="button"
            data-switch={w.id}
            aria-current={current}
            onMouseEnter={() => onPreloadWorld(w.id)}
            onFocus={() => onPreloadWorld(w.id)}
            onClick={() => onSwitch(w.id)}
            className="ln-bob group flex min-w-[104px] flex-1 cursor-pointer flex-col items-center rounded-lg text-center outline-offset-4 focus-visible:outline-2 focus-visible:outline-ln-cream sm:w-38 sm:flex-none"
            style={{ animationDuration: `${8.5 + i * 1.6}s` }}
          >
            <WorldMark
              id={w.id}
              className={`size-6 sm:size-7 ${current ? 'text-ln-1-lit' : 'text-ln-mist'}`}
            />
            <span className="relative flex h-10 w-full items-center justify-center sm:h-11">
              <svg
                className="absolute inset-0 size-full overflow-visible"
                viewBox="0 0 100 40"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 1 L50 5 L100 1 L88 39 L12 39 Z"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  className={
                    current
                      ? 'fill-ln-1-lit stroke-ln-1-lit'
                      : 'fill-ln-sky-1 stroke-ln-mist transition-colors duration-150 group-hover:fill-ln-sky-3'
                  }
                />
              </svg>
              <span
                className={`relative whitespace-nowrap font-ln text-sm font-bold leading-none sm:text-base ${
                  current ? 'text-ln-ink' : 'text-ln-cream'
                }`}
              >
                {w.name}
              </span>
            </span>
          </button>
        )
      })}
    </nav>
  )
}

const BANDS = [
  { top: 'top-[22%]', fill: 'fill-ln-sky-2', d: 'M0 14 Q60 0 128 12 T262 10 T400 4 V200 H0 Z' },
  { top: 'top-[38%]', fill: 'fill-ln-sky-3', d: 'M0 6 Q84 20 160 8 T300 16 T400 8 V200 H0 Z' },
  { top: 'top-[53%]', fill: 'fill-ln-sky-4', d: 'M0 12 Q70 2 150 14 T290 6 T400 14 V200 H0 Z' },
]

const STARS: [number, number, number][] = [
  [6, 26, 4],
  [36, 27, 3],
  [66, 25, 5],
  [92, 9.5, 4],
  [56, 3, 3],
  [33, 38, 3],
  [94, 41, 3],
  [61, 40, 4],
  [44, 9, 3],
  [80, 6, 5],
  [3, 38, 3],
  [71, 14, 3],
]

const RIPPLES: [number, number, number][] = [
  [20, 14, 70],
  [150, 9, 40],
  [230, 18, 90],
  [330, 10, 50],
  [70, 32, 110],
  [250, 38, 60],
  [10, 52, 60],
  [140, 58, 130],
  [320, 54, 70],
  [60, 76, 90],
  [220, 80, 120],
  [350, 88, 40],
]
