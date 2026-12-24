import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import gsap from 'gsap'
import { WORLD_LIST } from '../data/catalog'
import { useLocalTroveStore } from '../store/localStore'
import { SLIP_SIZE } from '../types/trove'
import type {
  CueName,
  Phase,
  ScreenId,
  ScreenPropsMap,
  StageProps,
  TroveMessage,
  WorldDefinition,
  WorldId,
} from '../types/trove'
import { preloadWorldFonts } from '../utils/fonts'
import { createSignal, useSoundPlayer } from '../utils/sound'
import { getLoadedWorld, loadWorld, preloadWorld } from '../themes/registry'
import { Flight } from './Flight'
import type { FlightMotion } from './Flight'

interface WorldStageProps<K extends ScreenId> {
  screen: K
  world: WorldId
  onWorldChange?: (next: WorldId) => void
  messages?: TroveMessage[]
  openId?: string | null
  favourites?: string[]
  view: (stage: StageProps) => Omit<ScreenPropsMap[K], keyof StageProps>
}

interface ViewportBox {
  x: number
  y: number
  width: number
  height: number
  rotate: number
  seen: boolean
}

export function WorldStage<K extends ScreenId>({
  screen,
  world: requestedWorld,
  onWorldChange,
  messages = [],
  openId = null,
  favourites = [],
  view,
}: WorldStageProps<K>) {
  const reducedPref = usePrefersReducedMotion()
  const reducedOverride = useLocalTroveStore((s) => s.reducedMotionOverride)
  const reduced = reducedPref || reducedOverride

  const sound = useLocalTroveStore((s) => s.soundEnabled)
  const setSound = useLocalTroveStore((s) => s.setSoundEnabled)
  const playCue = useSoundPlayer(sound)

  const [readyWorlds, setReadyWorlds] = useState<Partial<Record<WorldId, WorldDefinition>>>(() => {
    const initial = getLoadedWorld(requestedWorld)
    return initial ? { [requestedWorld]: initial } : {}
  })
  const [world, setWorld] = useState<WorldId>(requestedWorld)
  const [stack, setStack] = useState<WorldId[]>([requestedWorld])
  const [flying, setFlying] = useState(false)
  const [carried, setCarried] = useState<TroveMessage[]>([])
  const [kinds, setKinds] = useState<Record<string, WorldId>>({})
  const [liftedOpen, setLiftedOpen] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const runIdRef = useRef(0)
  const targetWorldRef = useRef<WorldId>(requestedWorld)
  const kindsNowRef = useRef<Record<string, WorldId>>({})
  const flightsRef = useRef<Record<string, FlightMotion>>({})

  // Ensure initial world module & fonts are loaded
  useEffect(() => {
    preloadWorldFonts(requestedWorld)
    if (!readyWorlds[requestedWorld]) {
      void loadWorld(requestedWorld).then((mod) => {
        setReadyWorlds((prev) => ({ ...prev, [requestedWorld]: mod }))
      })
    }
  }, [requestedWorld, readyWorlds])

  useEffect(() => {
    document.documentElement.setAttribute('data-world', world)
  }, [world])

  const handlePreload = useCallback((id: WorldId) => {
    preloadWorldFonts(id)
    preloadWorld(id)
  }, [])

  const switchTo = useCallback(
    async (next: WorldId, notifyParent = true) => {
      if (next === targetWorldRef.current && next === world) return
      const fromWorld = world
      targetWorldRef.current = next

      if (notifyParent) {
        onWorldChange?.(next)
      }

      preloadWorldFonts(next)
      const nextMod = readyWorlds[next] ?? (await loadWorld(next))
      setReadyWorlds((prev) => (prev[next] ? prev : { ...prev, [next]: nextMod }))

      // Abort if another switch superseded this one while loading the chunk
      if (targetWorldRef.current !== next) return

      const stage = rootRef.current
      if (!stage) {
        setWorld(next)
        setStack([next])
        return
      }

      const maxCarry = window.innerWidth < 768 ? 8 : 12
      if (!flying && fromWorld !== next) {
        const lifted: TroveMessage[] = []
        for (const msg of messages) {
          const from = measureCurrentViewportBox(stage, fromWorld, msg.id)
          if (!from || (!from.seen && messages.length > maxCarry)) continue
          if (lifted.length >= maxCarry) break
          const fm = (flightsRef.current[msg.id] ??= newFlightMotion())
          fm.x.set(from.x)
          fm.y.set(from.y)
          fm.rotate.set(from.rotate)
          fm.width.set(from.width)
          fm.height.set(from.height)
          fm.u.set(1)
          kindsNowRef.current[msg.id] = fromWorld
          lifted.push(msg)
        }
        setKinds({ ...kindsNowRef.current })
        setCarried(lifted)
        setLiftedOpen(openId)
      }

      playCue(next, 'arrive')
      setFlying(true)
      setStack(fromWorld === next ? [next] : [fromWorld, next])
      setWorld(next)
    },
    [world, readyWorlds, flying, messages, openId, playCue, onWorldChange]
  )

  // Sync external world prop changes ONLY when requestedWorld genuinely differs from targetWorldRef
  const latestSwitchRef = useRef(switchTo)
  useEffect(() => {
    latestSwitchRef.current = switchTo
  }, [switchTo])
  useEffect(() => {
    if (requestedWorld !== targetWorldRef.current) {
      void latestSwitchRef.current(requestedWorld, false)
    }
  }, [requestedWorld])

  // Execute GSAP flight & morph choreography whenever `flying` & `world` update
  useLayoutEffect(() => {
    const stage = rootRef.current
    const targetDef = readyWorlds[world]
    if (!flying || !stage || !targetDef) return

    const runId = ++runIdRef.current
    const isLive = () => runIdRef.current === runId
    const feel = targetDef.arrival

    const setKind = (msgId: string) => {
      kindsNowRef.current[msgId] = world
      setKinds({ ...kindsNowRef.current })
    }

    const ctx = gsap.context(() => {
      const master = gsap.timeline({
        onComplete: () => {
          if (!isLive()) return
          setFlying(false)
          setCarried([])
          setLiftedOpen(null)
          setStack([world])
        },
      })

      if (reduced) {
        for (const msg of carried) {
          const fm = flightsRef.current[msg.id]
          const slot = measureRestingViewportBox(stage, world, msg.id)
          if (slot && fm) {
            fm.x.set(slot.x)
            fm.y.set(slot.y)
            fm.rotate.set(slot.rotate)
            fm.width.set(slot.width)
            fm.height.set(slot.height)
            fm.u.set(1)
          }
          setKind(msg.id)
        }
        master.to({}, { duration: 0.22 })
        return
      }

      if (carried.length === 0) {
        master.to({}, { duration: 0.28 })
        return
      }

      carried.forEach((msg, idx) => {
        const fm = flightsRef.current[msg.id]
        if (!fm) return
        const slot = measureRestingViewportBox(stage, world, msg.id)
        const dest = slot ?? {
          x: fm.x.get(),
          y: window.innerHeight + 60,
          width: SLIP_SIZE.width,
          height: SLIP_SIZE.height,
          rotate: 0,
        }
        const delay = idx * feel.stagger
        const side = idx % 2 === 0 ? 1 : -1

        const proxy = {
          x: fm.x.get(),
          y: fm.y.get(),
          rot: fm.rotate.get(),
          u: fm.u.get(),
        }

        const itemTl = gsap.timeline()

        // 1. Fold outgoing object down to a coloured paper slip (u: 1 -> 0)
        const foldDur = Math.max(0.1, feel.fold * Math.min(1, proxy.u))
        itemTl.to(
          proxy,
          {
            u: 0,
            duration: foldDur,
            ease: 'power2.inOut',
            onUpdate: () => fm.u.set(proxy.u),
            onComplete: () => {
              if (!isLive()) return
              fm.width.set(dest.width)
              fm.height.set(dest.height)
              setKind(msg.id)
            },
          },
          0
        )

        // 2. Glide across the viewport to the target slot with subtle swing flutter
        const travelStart = foldDur * 0.45
        itemTl.to(
          proxy,
          {
            x: dest.x,
            duration: feel.travel,
            ease: feel.easeX,
            onUpdate: () => fm.x.set(proxy.x),
          },
          travelStart
        )
        itemTl.to(
          proxy,
          {
            y: dest.y,
            duration: feel.travel,
            ease: feel.easeY,
            onUpdate: () => fm.y.set(proxy.y),
          },
          travelStart
        )
        itemTl.to(
          proxy,
          {
            keyframes: [
              { rot: feel.swing * side, duration: feel.travel * 0.36, ease: 'sine.out' },
              { rot: feel.swing * side * -0.45, duration: feel.travel * 0.34, ease: 'sine.inOut' },
              { rot: dest.rotate, duration: feel.travel * 0.3, ease: 'sine.out' },
            ],
            onUpdate: () => fm.rotate.set(proxy.rot),
          },
          travelStart
        )

        // 3. Unfold into the incoming world's tactile Object (u: 0 -> 1)
        if (slot) {
          itemTl.to(
            proxy,
            {
              u: 1,
              duration: feel.unfold,
              ease: feel.easeUnfold,
              onUpdate: () => fm.u.set(proxy.u),
            },
            foldDur + feel.hang
          )
        }

        master.add(itemTl, delay)
      })
    }, stage)

    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, flying, readyWorlds])

  const worldChoices = useMemo(
    () =>
      WORLD_LIST.map(({ id, name, tagline, swatch }) => ({
        id,
        name,
        tagline,
        swatch,
      })),
    []
  )

  const topIdx = stack.indexOf(world)
  const phaseOf = (id: WorldId): Phase => {
    if (id === world) return 'in'
    return stack.indexOf(id) > topIdx ? 'out' : 'under'
  }

  return (
    <div
      ref={rootRef}
      data-motion={reduced ? 'reduced' : 'full'}
      className="relative min-h-dvh w-full"
    >
      {stack.map((id) => {
        const mod = readyWorlds[id]
        if (!mod) {
          return (
            <div
              key={id}
              className="flex min-h-dvh items-center justify-center font-mono-tab text-xs uppercase tracking-widest opacity-60"
            >
              Preparing {id}…
            </div>
          )
        }
        const phase = phaseOf(id)
        const stageProps: StageProps = {
          world: id,
          phase,
          flying,
          carried: carried.map((m) => m.id),
          reduced,
          openId: phase === 'in' && flying ? null : openId,
          worlds: worldChoices,
          onSwitch: (next) => void switchTo(next),
          onPreloadWorld: handlePreload,
          sound,
          onToggleSound: () => setSound(!sound),
          play: (cue: CueName) => playCue(id, cue),
        }
        const ScreenComp = mod.screens[screen] as ComponentType<ScreenPropsMap[K]>
        return (
          <div
            key={id}
            aria-hidden={phase !== 'in'}
            className={
              phase === 'in'
                ? 'relative z-10 isolate min-h-dvh w-full'
                : 'pointer-events-none fixed inset-0 z-0 isolate overflow-hidden'
            }
            style={{
              opacity: phase === 'in' ? 1 : 0,
              transition: 'opacity 200ms ease',
            }}
          >
            <ScreenComp {...({ ...stageProps, ...view(stageProps) } as ScreenPropsMap[K])} />
          </div>
        )
      })}

      {flying && carried.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          {carried.map((msg) => {
            const kindId = kinds[msg.id] ?? world
            const Obj = readyWorlds[kindId]?.Object
            const fm = flightsRef.current[msg.id]
            if (!Obj || !fm) return null
            return (
              <Flight
                key={msg.id}
                message={msg}
                motion={fm}
                ObjectComponent={Obj}
                open={liftedOpen === msg.id && kindId !== world}
                favourite={favourites.includes(msg.id) || msg.keptClose}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

function newFlightMotion(): FlightMotion {
  return {
    x: createSignal(0),
    y: createSignal(0),
    rotate: createSignal(0),
    width: createSignal(SLIP_SIZE.width),
    height: createSignal(SLIP_SIZE.height),
    u: createSignal(1),
  }
}

function findSlotEl(stage: HTMLElement, attr: string, world: WorldId, id: string) {
  return stage.querySelector<HTMLElement>(`[${attr}="${world}:${id}"]`)
}

function measureCurrentViewportBox(
  stage: HTMLElement,
  world: WorldId,
  id: string
): ViewportBox | null {
  const el =
    findSlotEl(stage, 'data-open-wish', world, id) ?? findSlotEl(stage, 'data-slot', world, id)
  if (!el) return null
  const rect = el.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  return {
    x: rect.left + rect.width / 2,
    y: Math.min(Math.max(rect.top + rect.height / 2, -80), vh + 80),
    width: el.offsetWidth || rect.width,
    height: el.offsetHeight || rect.height,
    rotate: Number(el.dataset.rotate ?? 0),
    seen: rect.bottom > 0 && rect.top < vh && rect.right > 0 && rect.left < vw,
  }
}

/**
 * Walks offsetLeft/offsetTop up to document body and subtracts window scroll so CSS entrance
 * transforms on incoming containers never skew the destination coordinates.
 */
function measureRestingViewportBox(
  stage: HTMLElement,
  world: WorldId,
  id: string
): Omit<ViewportBox, 'seen'> | null {
  const el = findSlotEl(stage, 'data-slot', world, id)
  if (!el) return null
  let x = el.offsetWidth / 2
  let y = el.offsetHeight / 2
  let node: HTMLElement | null = el
  while (node && node !== document.body && node !== document.documentElement) {
    x += node.offsetLeft
    y += node.offsetTop
    const parent = node.offsetParent as HTMLElement | null
    if (parent && parent !== document.body && parent !== document.documentElement) {
      x += parent.clientLeft - parent.scrollLeft
      y += parent.clientTop - parent.scrollTop
    }
    node = parent
  }
  return {
    x: x - window.scrollX,
    y: y - window.scrollY,
    width: el.offsetWidth,
    height: el.offsetHeight,
    rotate: Number(el.dataset.rotate ?? 0),
  }
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}
