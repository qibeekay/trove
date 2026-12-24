import type { WorldId } from '../types/trove'

export function WorldMark({ id, className }: { id: WorldId; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d={MARKS[id]} fillRule="evenodd" />
    </svg>
  )
}

const MARKS: Record<WorldId, string> = {
  lanterns:
    'M12 2h8v3h-8Z M11 6h10l2.5 3.5h-15Z M7.5 11h17l.8 4H6.7Z M6.7 16.5h18.6l-.8 4h-17Z M8.5 22h15L21 25.5h-10Z M12 26.5h8v2.5h-8Z',
  receipt:
    'M7 2h18v28l-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5Z M10 7v2h12V7Z M10 12v2h8v-2Z M10 17v2h12v-2Z M10 22v2h5v-2Z',
  paper:
    'M5 5h22v17l-6 5H5Z M21 22h6l-6 5Z M9 10h14v2H9Z M9 15h10v2H9Z',
  mixtape:
    'M2 7h28v18H2Z M8 14a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0Z M17.6 14a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0Z M7 21h18v2H7Z',
}
