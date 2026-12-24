import { create } from 'zustand'

interface ToastItem {
  id: number
  text: string
}

interface ToastState {
  items: ToastItem[]
  push: (text: string) => void
}

let seq = 1

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (text) => {
    const id = seq++
    set((s) => ({ items: [...s.items.slice(-2), { id, text }] }))
    setTimeout(() => {
      set((s) => ({ items: s.items.filter((t) => t.id !== id) }))
    }, 2800)
  },
}))

export const notify = (text: string) => useToastStore.getState().push(text)

export function ToastHost() {
  const items = useToastStore((s) => s.items)
  if (items.length === 0) return null
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-5 z-[80] flex flex-col items-center gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className="pointer-events-auto rounded-full px-5 py-2.5 text-xs font-bold shadow-2xl"
          style={{
            backgroundColor: 'var(--t-accent)',
            color: 'var(--t-accent-ink)',
            border: '1px solid var(--t-border-strong)',
          }}
        >
          {item.text}
        </div>
      ))}
    </div>
  )
}
