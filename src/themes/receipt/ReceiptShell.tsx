import type { ReactNode } from 'react'
import { WorldMark } from '../../stage/WorldMark'
import type { Phase, StageProps, WorldId } from '../../types/trove'

export function CounterBackdrop({ phase }: { phase: Phase }) {
  const down = phase !== 'in'
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-200"
      style={{ opacity: down ? 0 : 1 }}
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="absolute inset-y-0 overflow-hidden bg-rc-counter transition-transform duration-300"
          style={{
            left: `${(i * 100) / 6}%`,
            width: `calc(${100 / 6}% + 1px)`,
            transform: down ? `translateY(${i % 2 ? '102%' : '-102%'})` : 'translateY(0)',
          }}
        >
          <svg className="size-full">
            <defs>
              <pattern id={`rc-fleck-${i}`} width="96" height="88" patternUnits="userSpaceOnUse">
                <g className="stroke-rc-fleck" strokeWidth="3.5" strokeLinecap="round" fill="none">
                  <path d="M12 20 q7 -9 14 0" />
                  <path d="M62 12 l8 7" />
                  <path d="M84 46 q-8 -4 -7 6" />
                  <path d="M36 54 l-9 5" />
                  <path d="M58 76 q8 5 12 -3" />
                  <path d="M10 78 l3 -7" />
                </g>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#rc-fleck-${i})`} />
          </svg>
        </div>
      ))}
    </div>
  )
}

export function ModeKeys({
  worlds,
  active = 'receipt',
  onSwitch,
  onPreloadWorld,
}: Pick<StageProps, 'worlds' | 'onSwitch' | 'onPreloadWorld'> & { active?: WorldId }) {
  return (
    <nav aria-label="Switch ritual theme" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {worlds.map((w) => {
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
            className={`flex h-12 cursor-pointer items-center justify-center gap-1.5 px-2 font-rc text-xs font-bold uppercase transition-transform focus-visible:outline-2 focus-visible:outline-rc-go ${
              current
                ? 'translate-y-1 bg-rc-counter text-rc-ink'
                : 'border-b-4 border-rc-key-edge bg-rc-key text-rc-ink hover:bg-white active:translate-y-1 active:border-b-0'
            }`}
          >
            <WorldMark id={w.id} className="size-4 shrink-0" />
            <span className="truncate">{w.name}</span>
          </button>
        )
      })}
    </nav>
  )
}

export function Barcode() {
  const widths = '3121123211321112231121321113221131211232112311213211'.split('').map(Number)
  const bars = widths.reduce<{ total: number; items: { key: number; x: number; w: number }[] }>(
    (acc, w, i) => {
      if (i % 2 === 0) acc.items.push({ key: i, x: acc.total, w })
      acc.total += w
      return acc
    },
    { total: 0, items: [] }
  )
  return (
    <svg
      aria-hidden="true"
      className="h-14 w-full fill-rc-ink"
      viewBox={`0 0 ${bars.total} 10`}
      preserveAspectRatio="none"
    >
      {bars.items.map((b) => (
        <rect key={b.key} x={b.x} width={b.w} height="10" />
      ))}
    </svg>
  )
}

export function ZigzagTear() {
  return (
    <svg
      aria-hidden="true"
      className="h-3 w-full fill-rc-paper"
      preserveAspectRatio="none"
      viewBox="0 0 240 10"
    >
      <path
        d={`M0 0 ${Array.from({ length: 24 }, (_, i) => `L${i * 10 + 5} 10 L${i * 10 + 10} 0`).join(' ')} Z`}
      />
    </svg>
  )
}

export function ReceiptTopRegister({
  status,
  sound,
  onToggleSound,
  onHome,
  rightAction,
}: {
  status: string
  sound: boolean
  onToggleSound: () => void
  onHome?: () => void
  rightAction?: ReactNode
}) {
  return (
    <header className="sticky top-0 z-30 border-b-[5px] border-black bg-rc-till text-rc-key">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-8">
        {onHome ? (
          <button
            type="button"
            onClick={onHome}
            className="cursor-pointer font-rc-tall text-5xl leading-none tracking-wide text-rc-key"
          >
            TROVE
          </button>
        ) : (
          <span className="font-rc-tall text-5xl leading-none tracking-wide text-rc-key">
            TROVE
          </span>
        )}
        <p
          aria-live="polite"
          className="min-w-0 flex-1 truncate bg-black px-3 py-2 font-rc text-xs font-bold uppercase text-rc-go"
        >
          {status}
          <span aria-hidden="true" className="rc-blink">
            _
          </span>
        </p>
        {rightAction}
        <button
          type="button"
          aria-pressed={sound}
          onClick={onToggleSound}
          className="h-10 shrink-0 cursor-pointer border border-rc-till-edge px-2.5 font-rc text-xs font-bold uppercase text-rc-key hover:text-rc-go"
        >
          Beep: {sound ? 'ON' : 'OFF'}
        </button>
      </div>
    </header>
  )
}

export const TILL_GREEN_BTN =
  'flex min-h-[58px] cursor-pointer items-center justify-between gap-3 border-b-[5px] border-rc-go-edge bg-rc-go px-5 py-3 text-left font-rc uppercase text-rc-ink transition-colors hover:bg-white active:translate-y-1 active:border-b-0 disabled:opacity-50'
