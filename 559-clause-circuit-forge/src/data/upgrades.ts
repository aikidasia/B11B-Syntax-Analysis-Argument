import type { UpgradeDef } from '../types';

export const BRASS_UPGRADES: UpgradeDef[] = [
  {
    id: 'insulated',
    name: 'Insulated Coupler',
    maxLevel: 3,
    costs: [120, 220, 340],
    descriptions: [
      'Absorbs 1 circuit short per manuscript without breaking your streak.',
      'Absorbs 2 circuit shorts per manuscript with instant recovery.',
      'Absorbs 3 circuit shorts per manuscript—full surge immunity.',
    ],
  },
  {
    id: 'repellent',
    name: 'Ink Repellent',
    maxLevel: 3,
    costs: [100, 190, 300],
    descriptions: [
      'Shrinks spilled ink blotches by 25% and slows ink drips.',
      'Shrinks ink blotches by 45%—one quick tap wipes any spill.',
      'Coats the drafting slate: 65% smaller blotches and rare spills.',
    ],
  },
  {
    id: 'magnifier',
    name: 'Precision Magnifier',
    maxLevel: 3,
    costs: [110, 210, 320],
    descriptions: [
      'Underlines full clauses in gold and fragments/asides in cyan.',
      'Adds inline [FULL CLAUSE] and [ASIDE/LIST] circuit badges.',
      'Reveals a live clause-circuit schematic hint for the active socket.',
    ],
  },
];
