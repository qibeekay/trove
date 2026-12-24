import type { WorldId } from '../types/trove'

const FONT_HREFS: Partial<Record<WorldId, string>> = {
  lanterns:
    'https://fonts.googleapis.com/css2?family=Bona+Nova:ital,wght@0,400;0,700;1,400&display=swap',
  receipt: 'https://fonts.googleapis.com/css2?family=Six+Caps&display=swap',
}

const injected = new Set<string>()

export function preloadWorldFonts(world: WorldId): void {
  if (typeof document === 'undefined') return
  const href = FONT_HREFS[world]
  if (!href || injected.has(href)) return
  injected.add(href)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}
