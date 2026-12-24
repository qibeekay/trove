import { useEffect, useState } from 'react'
import { Flag, X } from 'lucide-react'
import { REPORT_REASONS } from '../data/catalog'

interface ReportDialogProps {
  open: boolean
  itemLabel: string
  onCancel: () => void
  onConfirm: (reason: string) => void
}

export function ReportDialog({ open, itemLabel, onCancel, onConfirm }: ReportDialogProps) {
  const [reason, setReason] = useState(REPORT_REASONS[0])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Report ${itemLabel}`}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag className="size-4 text-rose-500" />
            <h3 className="font-display text-lg font-semibold">Report {itemLabel}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="cursor-pointer rounded-full p-1.5 opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--t-ink-muted)' }}>
          Reporting hides this {itemLabel} from your inbox immediately and flags the sender for
          abuse filtering.
        </p>

        <div className="mt-4 space-y-2">
          {REPORT_REASONS.map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: reason === r ? 'var(--t-surface-alt)' : 'transparent',
                border: '1px solid var(--t-border)',
              }}
            >
              <input
                type="radio"
                name="report-reason"
                checked={reason === r}
                onChange={() => setReason(r)}
              />
              <span>{r}</span>
            </label>
          ))}
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold"
            style={{ border: '1px solid var(--t-border-strong)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason)}
            className="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            Report & remove
          </button>
        </div>
      </div>
    </div>
  )
}
