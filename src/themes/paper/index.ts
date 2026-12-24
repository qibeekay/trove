import type { WorldDefinition } from '../../types/trove'
import { WORLD_CUES } from '../../utils/sound'
import { PaperObject } from './PaperObject'
import {
  PaperClaim,
  PaperHome,
  PaperInbox,
  PaperLink,
  PaperSent,
  PaperShare,
} from './screens'

export const world: WorldDefinition = {
  id: 'paper',
  name: 'Paper Desk',
  tagline: 'Warm washi graph grid, blossoms & peeled sticky notes',
  Object: PaperObject,
  screens: {
    home: PaperHome,
    claim: PaperClaim,
    link: PaperLink,
    sent: PaperSent,
    inbox: PaperInbox,
    share: PaperShare,
  },
  arrival: {
    stagger: 0.055,
    fold: 0.24,
    travel: 0.68,
    hang: 0.22,
    unfold: 0.38,
    easeX: 'power2.inOut',
    easeY: 'power3.out',
    easeUnfold: 'back.out(1.4)',
    swing: 10,
  },
  cues: WORLD_CUES.paper,
}
