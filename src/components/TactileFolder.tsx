import type { ReactNode } from 'react'

interface TactileFolderProps {
  title: string
  count: number
  unitLabel?: string
  color: string
  backColor: string
  inkColor?: string
  peeks: string[]
  icon: ReactNode
  active?: boolean
  onClick: () => void
}

export function TactileFolder({
  title,
  count,
  unitLabel,
  color,
  backColor,
  inkColor = '#121211',
  peeks,
  icon,
  active = false,
  onClick,
}: TactileFolderProps) {
  const label = unitLabel ? `${count} ${unitLabel}` : `${count} ${count === 1 ? 'note' : 'notes'}`

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group relative w-full cursor-pointer pt-8 text-left transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 active:scale-[0.98] ${
        active ? 'scale-[1.02]' : 'hover:-translate-y-1'
      }`}
    >
      <div
        className="absolute left-0 top-2 h-12 w-[44%] rounded-t-2xl"
        style={{ backgroundColor: backColor }}
      />
      <div
        className="absolute inset-x-0 top-4 h-16 rounded-t-2xl"
        style={{ backgroundColor: backColor }}
      />

      <div className="pointer-events-none relative z-10 mx-3 -mb-6 h-12">
        {peeks.slice(0, 3).map((text, idx) => {
          const rot = idx === 0 ? -8 : idx === 1 ? 2 : 10
          const leftPos = idx === 0 ? '4%' : idx === 1 ? '28%' : '54%'
          const bg = idx === 0 ? '#FFFFFF' : idx === 1 ? '#FBF7EE' : '#F3F4F6'
          return (
            <div
              key={idx}
              className="absolute top-0 h-14 w-[42%] overflow-hidden rounded-lg border border-black/10 p-1.5 shadow-sm transition-transform duration-200 group-hover:-translate-y-2.5"
              style={{
                left: leftPos,
                backgroundColor: bg,
                transform: `rotate(${rot}deg)`,
                zIndex: idx === 1 ? 3 : 2,
              }}
            >
              <p className="line-clamp-3 text-[8.5px] font-medium leading-[1.2] text-neutral-700">
                {text}
              </p>
            </div>
          )
        })}
      </div>

      <div
        className="relative z-20 flex items-end justify-between gap-2 rounded-2xl px-3.5 pb-3.5 pt-5 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.28)] transition-shadow group-hover:shadow-[0_18px_32px_-12px_rgba(0,0,0,0.34)]"
        style={{
          backgroundColor: color,
          clipPath: 'polygon(0 11px, 34% 11px, 44% 0, 100% 0, 100% 100%, 0 100%)',
        }}
      >
        <div className="min-w-0">
          <p
            className="truncate font-display text-sm font-semibold leading-tight tracking-tight sm:text-base"
            style={{ color: inkColor }}
          >
            {title}
          </p>
          <p className="mt-0.5 font-mono-tab text-[11px] opacity-75" style={{ color: inkColor }}>
            {label}
          </p>
        </div>
        <div
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/85 text-neutral-900 shadow-sm transition-transform group-hover:scale-110 sm:size-8"
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>

      {active && (
        <span
          className="mx-auto mt-1.5 block h-1 w-10 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
    </button>
  )
}
