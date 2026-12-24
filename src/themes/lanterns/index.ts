import type { WorldDefinition } from '../../types/trove'
import { WORLD_CUES } from '../../utils/sound'
import { LanternObject } from './LanternObject'
import {
  LanternClaim,
  LanternHome,
  LanternInbox,
  LanternLink,
  LanternSent,
  LanternShare,
} from './screens'

export const world: WorldDefinition = {
  id: 'lanterns',
  name: 'Lanterns',
  tagline: 'Floating paper lights over a woodblock night river',
  Object: LanternObject,
  screens: {
    home: LanternHome,
    claim: LanternClaim,
    link: LanternLink,
    sent: LanternSent,
    inbox: LanternInbox,
    share: LanternShare,
  },
  arrival: {
    stagger: 0.06,
    fold: 0.26,
    travel: 0.78,
    hang: 0.28,
    unfold: 0.46,
    easeX: 'power2.inOut',
    easeY: 'power3.inOut',
    easeUnfold: 'back.out(1.55)',
    swing: 9,
  },
  cues: WORLD_CUES.lanterns,
}
