import type { WorldDefinition, WorldId } from '../types/trove'

const cache: Partial<Record<WorldId, WorldDefinition>> = {}
const inflight: Partial<Record<WorldId, Promise<WorldDefinition>>> = {}

const loaders: Record<WorldId, () => Promise<{ world: WorldDefinition }>> = {
  lanterns: () => import('./lanterns'),
  receipt: () => import('./receipt'),
  paper: () => import('./paper'),
  mixtape: () => import('./mixtape'),
}

export function getLoadedWorld(id: WorldId): WorldDefinition | undefined {
  return cache[id]
}

export function loadWorld(id: WorldId): Promise<WorldDefinition> {
  if (cache[id]) return Promise.resolve(cache[id]!)
  if (inflight[id]) return inflight[id]!

  const promise = loaders[id]().then((mod) => {
    cache[id] = mod.world
    delete inflight[id]
    return mod.world
  })
  inflight[id] = promise
  return promise
}

export function preloadWorld(id: WorldId): void {
  if (!cache[id] && !inflight[id]) {
    void loadWorld(id)
  }
}
