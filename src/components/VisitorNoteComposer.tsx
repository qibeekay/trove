import { EyeOff, HelpCircle, Music, Send, UserCheck } from 'lucide-react'
import {
  CLUE_PROMPTS,
  DOODLE_OPTIONS,
  VARIANT_LIST,
  VARIANT_PALETTES,
} from '../data/catalog'
import type {
  CueName,
  MessageDraft,
  MessageKind,
  SenderMode,
  WorldId,
} from '../types/trove'
import { DoodleArt } from './DoodleArt'

interface VisitorNoteComposerProps {
  world: WorldId
  recipientName: string
  signedOnly: boolean
  draft: MessageDraft
  onUpdate: (patch: Partial<MessageDraft>) => void
  sending: boolean
  error: string | null
  onSubmit: () => void
  play: (cue: CueName) => void
}

const KINDS: { id: MessageKind; label: string; sub: string }[] = [
  { id: 'wish', label: 'Good Wish', sub: 'Prayer, blessing, or soft-life wish' },
  { id: 'memory', label: 'Sweet Memory', sub: 'One moment una no fit forget' },
  { id: 'note', label: 'Confession / Gist', sub: 'Talk wetin dey your mind' },
]

export function VisitorNoteComposer({
  world,
  recipientName,
  signedOnly,
  draft,
  onUpdate,
  sending,
  error,
  onSubmit,
  play,
}: VisitorNoteComposerProps) {
  const palette = VARIANT_PALETTES[draft.variant] ?? VARIANT_PALETTES[3]

  const submitLabel =
    world === 'lanterns'
      ? sending
        ? 'Releasing lantern…'
        : `Release lantern for ${recipientName}`
      : world === 'receipt'
        ? sending
          ? 'Printing line…'
          : `Ring up on ${recipientName}’s tab`
        : world === 'mixtape'
          ? sending
            ? 'Recording to tape…'
            : `Record to ${recipientName}’s tape`
          : sending
            ? 'Pinning note…'
            : `Pin to ${recipientName}’s Trove`

  return (
    <div
      className="rounded-3xl p-6 shadow-xl sm:p-8"
      style={{
        backgroundColor: 'var(--t-surface)',
        color: 'var(--t-ink)',
        border: '1px solid var(--t-border-strong)',
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          play('send')
          onSubmit()
        }}
        className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Kind */}
          <div className="space-y-2">
            <span className="block font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-75">
              1. What are you leaving for {recipientName}?
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {KINDS.map((k) => {
                const active = draft.kind === k.id
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      play('tap')
                      onUpdate({ kind: k.id })
                    }}
                    className="cursor-pointer rounded-xl p-3 text-left transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--t-accent)' : 'var(--t-surface-alt)',
                      color: active ? 'var(--t-accent-ink)' : 'var(--t-ink)',
                      border: `1.5px solid ${active ? 'var(--t-accent)' : 'var(--t-border)'}`,
                    }}
                  >
                    <p className="text-xs font-bold sm:text-sm">{k.label}</p>
                    <p className="mt-0.5 text-[11px] opacity-75">{k.sub}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Body */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="visitor-note-body"
                className="font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-75"
              >
                2. Your message
              </label>
              <span className="font-mono-tab text-[11px] opacity-65">{draft.body.length}/500</span>
            </div>
            <textarea
              id="visitor-note-body"
              rows={4}
              maxLength={500}
              value={draft.body}
              onChange={(e) => onUpdate({ body: e.target.value })}
              placeholder={
                draft.kind === 'memory'
                  ? 'Remind them of one memory wey still dey make you laugh…'
                  : draft.kind === 'wish'
                    ? `Drop a sweet prayer or good wish for ${recipientName}…`
                    : 'Talk wetin dey your chest — confession, hype, or honest gist…'
              }
              className="w-full resize-none rounded-2xl bg-transparent p-4 text-base leading-relaxed focus:outline-none"
              style={{ border: '1.5px solid var(--t-border-strong)' }}
            />
          </div>

          {/* 3. Identity: Hide face, Small clue, or Full chest */}
          <div className="space-y-3">
            <span className="block font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-75">
              3. Who dey talk? (Hide face or talk am with full chest)
            </span>
            {signedOnly ? (
              <p className="text-xs opacity-80">
                {recipientName} set am to Full Chest only — add your name below!
              </p>
            ) : (
              <div
                className="inline-flex flex-wrap gap-1 rounded-xl p-1"
                style={{
                  backgroundColor: 'var(--t-surface-alt)',
                  border: '1px solid var(--t-border)',
                }}
              >
                {(
                  [
                    ['anonymous', 'Hide face (No name)', EyeOff],
                    ['clue', 'Drop small clue', HelpCircle],
                    ['signed', 'Full chest (My name)', UserCheck],
                  ] as [SenderMode, string, typeof EyeOff][]
                ).map(([mode, label, Icon]) => {
                  const active = draft.senderMode === mode
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        play('tap')
                        onUpdate({ senderMode: mode })
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold"
                      style={{
                        backgroundColor: active ? 'var(--t-accent)' : 'transparent',
                        color: active ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                      }}
                    >
                      <Icon className="size-3.5" />
                      {label}
                    </button>
                  )
                })}
              </div>
            )}

            {(signedOnly || draft.senderMode === 'signed') && (
              <div className="space-y-1">
                <input
                  type="text"
                  maxLength={48}
                  value={draft.senderName}
                  onChange={(e) => onUpdate({ senderName: e.target.value })}
                  placeholder="If you get mind, put your name with full chest…"
                  className="w-full rounded-xl bg-transparent px-4 py-2.5 text-sm font-medium focus:outline-none sm:max-w-md"
                  style={{ border: '1px solid var(--t-border-strong)' }}
                />
              </div>
            )}

            {!signedOnly && draft.senderMode === 'anonymous' && (
              <p className="text-xs opacity-75">
                Ghost mode active — nobody go know say na you drop am. (Or if you get mind, talk am
                with full chest!)
              </p>
            )}

            {!signedOnly && draft.senderMode === 'clue' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {CLUE_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onUpdate({ cluePrompt: p })}
                      className="cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor:
                          draft.cluePrompt === p ? 'var(--t-accent)' : 'var(--t-surface-alt)',
                        color:
                          draft.cluePrompt === p ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                        border: '1px solid var(--t-border)',
                      }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={100}
                  value={draft.clueText}
                  onChange={(e) => onUpdate({ clueText: e.target.value })}
                  placeholder="Give small expo, nickname, or emoji make dem guess…"
                  className="w-full rounded-xl bg-transparent px-4 py-2.5 text-sm font-medium focus:outline-none"
                  style={{ border: '1px solid var(--t-border-strong)' }}
                />
              </div>
            )}
          </div>

          {/* 4. Colour / Variant & Doodle / Song */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-75">
                4. Colour & style
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {VARIANT_LIST.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-label={v.name}
                    onClick={() => {
                      play('tap')
                      onUpdate({ variant: v.id })
                    }}
                    className="size-8 cursor-pointer rounded-full transition-transform hover:scale-110"
                    style={{
                      backgroundColor: v.bg,
                      outline: draft.variant === v.id ? '2.5px solid var(--t-ink)' : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-75">
                5. Stamp / song pairing
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DOODLE_OPTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onUpdate({ doodle: d.id })}
                    className="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor:
                        draft.doodle === d.id ? 'var(--t-accent)' : 'var(--t-surface-alt)',
                      color: draft.doodle === d.id ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Music className="size-4 shrink-0 opacity-65" />
            <input
              type="text"
              maxLength={80}
              value={draft.songTitle}
              onChange={(e) => onUpdate({ songTitle: e.target.value })}
              placeholder="Optional: a song title that reminds you of this (or drop a full Spotify playlist below)"
              className="w-full rounded-xl bg-transparent px-3.5 py-2 text-xs focus:outline-none"
              style={{ border: '1px solid var(--t-border)' }}
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-bold transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 sm:w-auto"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            <Send className="size-4" />
            {submitLabel}
          </button>
        </div>

        {/* Live Tactile Preview */}
        <div className="space-y-3 lg:col-span-5 lg:sticky lg:top-24">
          <p className="font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-70">
            Live preview — sealed until {recipientName} opens it
          </p>
          <div
            className="peel-card relative flex min-h-[300px] -rotate-1 flex-col justify-between rounded-xl p-6 shadow-2xl transition-colors"
            style={{ backgroundColor: palette.bg, color: palette.ink }}
          >
            <span className="masking-tape -top-2.5 left-1/2 h-5 w-24 -translate-x-1/2 -rotate-1" />
            <div className="flex items-center justify-between text-xs font-semibold" style={{ color: palette.muted }}>
              <span className="uppercase">{draft.kind} · For {recipientName}</span>
              <span className="font-mono-tab">SEALED NOTE</span>
            </div>

            <div className="relative my-5">
              <div className="pointer-events-none absolute -bottom-4 -right-2 h-24 w-28 opacity-15">
                <DoodleArt doodle={draft.doodle} stroke={palette.ink} />
              </div>
              <p className="relative z-10 break-words font-display text-xl font-semibold leading-snug">
                “{draft.body.trim() || 'Your wish, memory, or full-chest gist appears right here…'}”
              </p>
              {draft.songTitle.trim() && (
                <p className="mt-2 font-mono-tab text-[11px] font-bold">
                  ♪ {draft.songTitle.trim()}
                </p>
              )}
            </div>

            <div className="border-t border-black/15 pt-3 text-xs">
              {!signedOnly && draft.senderMode === 'clue' && (
                <p className="mb-1 opacity-85">
                  <strong>Clue ({draft.cluePrompt}):</strong>{' '}
                  {draft.clueText.trim() || 'Hidden until opened'}
                </p>
              )}
              <p className="font-bold">
                {signedOnly || draft.senderMode === 'signed'
                  ? `— ${draft.senderName.trim() || 'Full chest (your name)'}`
                  : draft.senderMode === 'clue'
                    ? '— Mystery friend (left small clue)'
                    : '— Somebody wey hide face'}
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
