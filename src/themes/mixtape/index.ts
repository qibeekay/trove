import type { WorldDefinition } from '../../types/trove'
import { WORLD_CUES } from '../../utils/sound'
import { MixtapeObject } from './MixtapeObject'
import {
  MixtapeClaim,
  MixtapeHome,
  MixtapeInbox,
  MixtapeLink,
  MixtapeSent,
  MixtapeShare,
} from './screens'

export const world: WorldDefinition = {
  id: 'mixtape',
  name: 'Mixtape',
  tagline: 'Obsidian grooves, Side A memories & Side B wishes',
  Object: MixtapeObject,
  screens: {
    home: MixtapeHome,
    claim: MixtapeClaim,
    link: MixtapeLink,
    sent: MixtapeSent,
    inbox: MixtapeInbox,
    share: MixtapeShare,
  },
  arrival: {
    stagger: 0.06,
    fold: 0.24,
    travel: 0.64,
    hang: 0.22,
    unfold: 0.34,
    easeX: 'power3.inOut',
    easeY: 'power2.out',
    easeUnfold: 'power3.out',
    swing: 8,
  },
  cues: WORLD_CUES.mixtape,
}
