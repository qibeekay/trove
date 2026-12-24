import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { WorldMark } from '../stage/WorldMark'
import type { ShareScreenProps } from '../types/trove'
import { FocusedShareContent } from './ShareSheetDrawer'
import type { ShareIntent } from './ShareSheetDrawer'

/**
 * Dedicated `/share` page powered by the same zero-overwhelm FocusedShareContent:
 * - When opened with a specific item (`?mode=message&msg=...`), shows ONLY that item's card preview above the fold.
 * - When opened generally (`/share`), shows the simple 4-choice "What do you want to share?" chooser first.
 */
export function ShareStudioPanel(props: ShareScreenProps) {
  const {
    world,
    worlds,
    onSwitch,
    onPreloadWorld,
    space,
    messages,
    playlists,
    messageUrl,
    mixtapeUrl,
    initialMode,
    hasExplicitMode = false,
    initialMessageId,
    initialPlaylistId,
    onBackToInbox,
    play,
  } = props

  const [intent, setIntent] = useState<ShareIntent>(() =>
    hasExplicitMode
      ? {
          view: 'focused',
          mode: initialMode,
          messageId: initialMessageId,
          playlistId: initialPlaylistId,
          locked: Boolean(initialMessageId || initialPlaylistId),
        }
      : { view: 'chooser' }
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            play('close')
            onBackToInbox()
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold sm:text-sm"
          style={{
            backgroundColor: 'var(--t-surface)',
            border: '1px solid var(--t-border-strong)',
          }}
        >
          <ArrowLeft className="size-4" />
          Back to inbox
        </button>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
          style={{ backgroundColor: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
          role="group"
          aria-label="Card theme"
        >
          {worlds.map((w) => {
            const active = w.id === world
            return (
              <button
                key={w.id}
                type="button"
                onMouseEnter={() => onPreloadWorld(w.id)}
                onFocus={() => onPreloadWorld(w.id)}
                onClick={() => onSwitch(w.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--t-accent)' : 'transparent',
                  color: active ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                }}
              >
                <WorldMark id={w.id} className="size-3.5" />
                <span className="hidden sm:inline">{w.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="rounded-3xl p-5 shadow-2xl sm:p-8"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1.5px solid var(--t-border-strong)',
        }}
      >
        <FocusedShareContent
          world={world}
          space={space}
          messages={messages}
          playlists={playlists}
          messageUrl={messageUrl}
          mixtapeUrl={mixtapeUrl}
          intent={intent}
          onChangeIntent={setIntent}
          play={play}
        />
      </div>
    </div>
  )
}
