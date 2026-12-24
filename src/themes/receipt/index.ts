import type { WorldDefinition } from '../../types/trove'
import { WORLD_CUES } from '../../utils/sound'
import { ReceiptObject } from './ReceiptObject'
import {
  ReceiptClaim,
  ReceiptHome,
  ReceiptInbox,
  ReceiptLink,
  ReceiptSent,
  ReceiptShare,
} from './screens'

export const world: WorldDefinition = {
  id: 'receipt',
  name: '2026 Receipt',
  tagline: 'Dry jokes & itemized memories on thermal paper',
  Object: ReceiptObject,
  screens: {
    home: ReceiptHome,
    claim: ReceiptClaim,
    link: ReceiptLink,
    sent: ReceiptSent,
    inbox: ReceiptInbox,
    share: ReceiptShare,
  },
  arrival: {
    stagger: 0.065,
    fold: 0.25,
    travel: 0.58,
    hang: 0.24,
    unfold: 0.26,
    easeX: 'power3.inOut',
    easeY: 'back.inOut(1.1)',
    easeUnfold: 'steps(7)',
    swing: -13,
  },
  cues: WORLD_CUES.receipt,
}
