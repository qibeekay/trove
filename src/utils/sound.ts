import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import type { Blip, CueName, SignalValue, WorldId } from '../types/trove'

export function createSignal(initial: number): SignalValue {
  let current = initial
  const listeners = new Set<(v: number) => void>()
  return {
    get: () => current,
    set: (v: number) => {
      if (current === v) return
      current = v
      listeners.forEach((fn) => fn(v))
    },
    subscribe: (fn) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}

export const FULL_SIGNAL: SignalValue = {
  get: () => 1,
  set: () => {},
  subscribe: () => () => {},
}

export function useSignalNumber(signal: SignalValue): number {
  return useSyncExternalStore(signal.subscribe, signal.get, signal.get)
}

export const WORLD_CUES: Record<WorldId, Record<CueName, Blip[]>> = {
  lanterns: {
    arrive: [
      { wave: 'sine', from: 392, at: 0.12, length: 1.5, gain: 0.065 },
      { wave: 'sine', from: 587.33, at: 0.42, length: 1.7, gain: 0.05 },
      { wave: 'sine', from: 783.99, at: 0.78, length: 2.0, gain: 0.04 },
    ],
    open: [
      { wave: 'sine', from: 523.25, at: 0, length: 1.3, gain: 0.065 },
      { wave: 'sine', from: 783.99, at: 0.11, length: 1.6, gain: 0.04 },
    ],
    close: [{ wave: 'sine', from: 523.25, to: 392, at: 0, length: 1.0, gain: 0.05 }],
    keep: [
      { wave: 'sine', from: 659.25, at: 0, length: 1.1, gain: 0.05 },
      { wave: 'sine', from: 1046.5, at: 0.09, length: 1.4, gain: 0.045 },
    ],
    tap: [{ wave: 'sine', from: 440, at: 0, length: 0.55, gain: 0.045 }],
    send: [{ wave: 'sine', from: 392, to: 880, at: 0, length: 1.5, gain: 0.06 }],
    fail: [{ wave: 'sine', from: 294, to: 196, at: 0, length: 0.8, gain: 0.06 }],
    needle: [{ wave: 'sine', from: 587.33, at: 0, length: 1.0, gain: 0.05 }],
  },
  receipt: {
    arrive: [0, 1, 2, 3, 4, 5].map((i) => ({
      wave: 'noise' as const,
      at: 0.25 + i * 0.085,
      length: 0.048,
      gain: 0.045,
    })),
    open: [
      { wave: 'noise', at: 0, length: 0.16, gain: 0.04 },
      { wave: 'square', from: 1244, at: 0.18, length: 0.065, gain: 0.028 },
    ],
    close: [{ wave: 'square', from: 622, at: 0, length: 0.065, gain: 0.028 }],
    keep: [
      { wave: 'square', from: 1244, at: 0, length: 0.055, gain: 0.03 },
      { wave: 'square', from: 1661, at: 0.08, length: 0.09, gain: 0.03 },
    ],
    tap: [{ wave: 'square', from: 988, at: 0, length: 0.06, gain: 0.026 }],
    send: [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      wave: 'noise' as const,
      at: i * 0.09,
      length: 0.055,
      gain: 0.045,
    })),
    fail: [
      { wave: 'square', from: 220, at: 0, length: 0.16, gain: 0.04 },
      { wave: 'square', from: 165, at: 0.2, length: 0.28, gain: 0.04 },
    ],
    needle: [{ wave: 'square', from: 1180, to: 420, at: 0, length: 0.06, gain: 0.03 }],
  },
  paper: {
    arrive: [
      { wave: 'noise', at: 0.05, length: 0.18, gain: 0.025 },
      { wave: 'triangle', from: 523.25, at: 0.22, length: 0.9, gain: 0.05 },
      { wave: 'triangle', from: 659.25, at: 0.36, length: 1.1, gain: 0.045 },
    ],
    open: [
      { wave: 'noise', at: 0, length: 0.09, gain: 0.022 },
      { wave: 'triangle', from: 587.33, at: 0.06, length: 0.85, gain: 0.05 },
    ],
    close: [{ wave: 'triangle', from: 493.88, to: 392, at: 0, length: 0.6, gain: 0.04 }],
    keep: [
      { wave: 'sine', from: 523.25, at: 0, length: 0.8, gain: 0.05 },
      { wave: 'sine', from: 659.25, at: 0.07, length: 0.9, gain: 0.05 },
      { wave: 'sine', from: 783.99, at: 0.14, length: 1.1, gain: 0.045 },
    ],
    tap: [{ wave: 'triangle', from: 660, to: 520, at: 0, length: 0.18, gain: 0.035 }],
    send: [
      { wave: 'noise', at: 0, length: 0.1, gain: 0.024 },
      { wave: 'sine', from: 440, to: 880, at: 0.08, length: 1.1, gain: 0.055 },
    ],
    fail: [{ wave: 'triangle', from: 260, to: 180, at: 0, length: 0.55, gain: 0.05 }],
    needle: [{ wave: 'triangle', from: 523.25, at: 0, length: 0.7, gain: 0.04 }],
  },
  mixtape: {
    arrive: [
      { wave: 'sine', from: 130, to: 52, at: 0.08, length: 0.16, gain: 0.09 },
      { wave: 'noise', at: 0.18, length: 0.22, gain: 0.03 },
      { wave: 'triangle', from: 440, at: 0.34, length: 1.1, gain: 0.045 },
    ],
    open: [
      { wave: 'square', from: 820, to: 340, at: 0, length: 0.045, gain: 0.028 },
      { wave: 'triangle', from: 523.25, at: 0.06, length: 0.9, gain: 0.045 },
    ],
    close: [{ wave: 'square', from: 420, to: 210, at: 0, length: 0.05, gain: 0.028 }],
    keep: [
      { wave: 'triangle', from: 587.33, at: 0, length: 0.85, gain: 0.045 },
      { wave: 'triangle', from: 880, at: 0.08, length: 1.1, gain: 0.04 },
    ],
    tap: [{ wave: 'square', from: 740, to: 420, at: 0, length: 0.04, gain: 0.024 }],
    send: [
      { wave: 'sine', from: 120, to: 46, at: 0, length: 0.15, gain: 0.09 },
      { wave: 'triangle', from: 440, to: 659.25, at: 0.14, length: 1.2, gain: 0.055 },
    ],
    fail: [{ wave: 'sawtooth', from: 196, to: 130, at: 0, length: 0.45, gain: 0.04 }],
    needle: [
      { wave: 'sine', from: 118, to: 42, at: 0, length: 0.16, gain: 0.11 },
      { wave: 'noise', at: 0.05, length: 0.26, gain: 0.032 },
    ],
  },
}

export function useSoundPlayer(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null)
  useEffect(() => () => void ctxRef.current?.close(), [])

  return useCallback(
    (world: WorldId, cue: CueName) => {
      if (!enabled || typeof window === 'undefined') return
      const blips = WORLD_CUES[world]?.[cue]
      if (!blips?.length) return
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      const ctx = (ctxRef.current ??= new Ctx())
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined)
      }
      for (const b of blips) playBlip(ctx, b)
    },
    [enabled]
  )
}

function playBlip(
  ctx: AudioContext,
  { wave, from = 440, to = from, at, length, gain }: Blip
): void {
  const start = ctx.currentTime + at
  const end = start + length
  const vol = ctx.createGain()
  vol.gain.setValueAtTime(0.0001, start)
  vol.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.03, length / 4))
  vol.gain.exponentialRampToValueAtTime(0.0001, end)
  vol.connect(ctx.destination)

  if (wave === 'noise') {
    const buf = ctx.createBuffer(1, Math.max(1, Math.ceil(ctx.sampleRate * length)), ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < ch.length; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length)
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1600
    filter.Q.value = 0.9
    src.connect(filter)
    filter.connect(vol)
    src.start(start)
    return
  }

  const osc = ctx.createOscillator()
  osc.type = wave
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), end)
  osc.connect(vol)
  osc.start(start)
  osc.stop(end)
}
