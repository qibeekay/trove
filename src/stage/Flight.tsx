import type { ComponentType } from 'react'
import { getSenderLabel, VARIANT_PALETTES } from '../data/catalog'
import { SLIP_SIZE } from '../types/trove'
import type { ObjectProps, SignalValue, TroveMessage } from '../types/trove'
import { useSignalNumber } from '../utils/sound'

export interface FlightMotion {
  x: SignalValue
  y: SignalValue
  rotate: SignalValue
  width: SignalValue
  height: SignalValue
  u: SignalValue
}

interface Props {
  message: TroveMessage
  motion: FlightMotion
  ObjectComponent: ComponentType<ObjectProps>
  open: boolean
  favourite: boolean
}

/**
 * Renders one message flying between worlds:
 * folds the outgoing world's Object onto a crisp coloured paper slip, glides across the stage,
 * and unfolds into the incoming world's Object.
 */
export function Flight({ message, motion, ObjectComponent, open, favourite }: Props) {
  const u = useSignalNumber(motion.u)
  const cx = useSignalNumber(motion.x)
  const cy = useSignalNumber(motion.y)
  const rot = useSignalNumber(motion.rotate)
  const targetW = useSignalNumber(motion.width)
  const targetH = useSignalNumber(motion.height)

  const w = SLIP_SIZE.width + (targetW - SLIP_SIZE.width) * u
  const h = SLIP_SIZE.height + (targetH - SLIP_SIZE.height) * u
  const left = cx - w / 2
  const top = cy - h / 2
  const slipOpacity = u <= 0.14 ? 1 : u >= 0.46 ? 0 : 1 - (u - 0.14) / 0.32
  const palette = VARIANT_PALETTES[message.variant] ?? VARIANT_PALETTES[1]

  return (
    <div
      className="absolute left-0 top-0 will-change-transform"
      style={{
        width: `${w}px`,
        height: `${h}px`,
        transform: `translate3d(${left}px, ${top}px, 0) rotate(${rot}deg)`,
      }}
    >
      <ObjectComponent message={message} u={motion.u} open={open} favourite={favourite} />
      {slipOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[4px] px-2.5 shadow-lg"
          style={{
            opacity: slipOpacity,
            backgroundColor: palette.bg,
            color: palette.ink,
          }}
        >
          <svg
            className="absolute inset-0 size-full opacity-25"
            preserveAspectRatio="none"
            viewBox="0 0 10 6"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} width="10" height="0.45" y={i + 0.8} fill={palette.back} />
            ))}
          </svg>
          <span className="relative truncate font-display text-xs font-bold leading-none">
            {getSenderLabel(message, 'Anonymous')}
          </span>
        </div>
      )}
    </div>
  )
}
