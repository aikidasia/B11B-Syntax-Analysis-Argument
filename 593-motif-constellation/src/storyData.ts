import type { ChapterDefinition, MotifDefinition, MotifId, StarNodeData } from './types';

export const MOTIFS: Record<MotifId, MotifDefinition> = {
  compass: {
    id: 'compass',
    name: 'Broken Compass',
    spriteKey: 'icon_compass',
    spritePath: 'assets/sprites/icon_compass.png',
    colorHex: '#5eead4',
    colorInt: 0x5eead4,
    arcSummary: 'Lost Direction → Self-Reliance & Inner Truth',
    themeLabel: 'Self-Reliance & Inner Truth',
    epigraph:
      '“When every borrowed needle fails to point north, the traveler discovers that direction was never kept in brass—it was waiting inside the resolve to keep walking.”',
    insight:
      'Across the four chapters, the broken compass transforms from a symbol of helplessness into a reminder that authentic guidance comes from within.',
    choices: [
      {
        id: 'compass-self-reliance',
        title: 'Self-Reliance & Inner Truth',
        description: 'Moving from lost direction toward trusting one’s own judgment and inner north.',
        correct: true,
        hint: '',
      },
      {
        id: 'compass-greed',
        title: 'Material Greed & Ambition',
        description: 'Obsessing over antique heirlooms and the pursuit of hidden treasure.',
        correct: false,
        hint: 'Re-read how Mara feels about the compass in Chapters III and IV: she stops relying on the broken needle and steers by her own bearings.',
      },
      {
        id: 'compass-fate',
        title: 'Inevitable Doom & Regret',
        description: 'Accepting that a damaged past makes every future voyage impossible.',
        correct: false,
        hint: 'Notice how the mood shifts in Chapter IV—the compass is no longer a sign of ruin, but a quiet tribute to her own navigation.',
      },
    ],
  },
  fog: {
    id: 'fog',
    name: 'Rising Fog',
    spriteKey: 'icon_fog',
    spritePath: 'assets/sprites/icon_fog.png',
    colorHex: '#c4b5fd',
    colorInt: 0xc4b5fd,
    arcSummary: 'Uncertainty → Hidden Secrets & Clarity',
    themeLabel: 'Hidden Secrets & Clarity',
    epigraph:
      '“What the mist conceals is never emptiness; stand still long enough to watch it lift, and every blurred outline becomes a truth you were finally ready to see.”',
    insight:
      'The rising fog begins as bewildering uncertainty, deepens into unspoken secrets, and clears at last into hard-won clarity.',
    choices: [
      {
        id: 'fog-weather',
        title: 'The Harshness of Nature',
        description: 'A purely physical storm showing how fragile travelers are against cold climates.',
        correct: false,
        hint: 'Look past the weather itself—each time the fog moves, it mirrors what is hidden or revealed in the story’s secrets.',
      },
      {
        id: 'fog-clarity',
        title: 'Hidden Secrets & Clarity',
        description: 'Moving through uncertainty and obscured truths until understanding breaks clear.',
        correct: true,
        hint: '',
      },
      {
        id: 'fog-isolation',
        title: 'Eternal Loneliness',
        description: 'A permanent barrier proving people can never truly understand one another.',
        correct: false,
        hint: 'In Chapter IV, the fog does not stay forever—it parts to reveal the harbor lights and the truth waiting beneath.',
      },
    ],
  },
  cage: {
    id: 'cage',
    name: 'Unlocked Cage',
    spriteKey: 'icon_cage',
    spritePath: 'assets/sprites/icon_cage.png',
    colorHex: '#fda4af',
    colorInt: 0xfda4af,
    arcSummary: 'Fear of Freedom → Courage & Liberation',
    themeLabel: 'Courage & Liberation',
    epigraph:
      '“An unlatched door is only half of freedom; the truer half is the quiet courage to step past familiar bars into an uncharted sky.”',
    insight:
      'The unlocked cage shifts from anxious hesitation inside familiar walls to the bold, joyful courage of stepping into liberation.',
    choices: [
      {
        id: 'cage-courage',
        title: 'Courage & Liberation',
        description: 'Overcoming the fear of the unknown to claim freedom once the latch is open.',
        correct: true,
        hint: '',
      },
      {
        id: 'cage-betrayal',
        title: 'Betrayal & Carelessness',
        description: 'Blaming others for forgetting to lock valuable possessions safely away.',
        correct: false,
        hint: 'Consider why the finch—and Mara herself—hesitates at the open latch in Chapter I before finally soaring in Chapter IV.',
      },
      {
        id: 'cage-nostalgia',
        title: 'Longing for Captivity',
        description: 'Believing that staying sheltered inside gilded bars is always wiser than leaving.',
        correct: false,
        hint: 'Check Chapter IV: the cage is left behind with a joyful leap into the morning wind, not regret.',
      },
    ],
  },
};

export const MOTIF_ORDER: MotifId[] = ['compass', 'fog', 'cage'];

export const CHAPTERS: ChapterDefinition[] = [
  {
    index: 0,
    numeral: 'I',
    title: 'The Departure',
    excerptHtml:
      'At dawn Mara stared at her grandfather’s <span class="motif-term compass">broken compass</span>, its bent needle trembling uselessly in her palm. Outside the pier, <span class="motif-term fog">rising fog</span> swallowed the horizon before the ferry even cast off. On the bench beside her sat an <span class="motif-term cage">unlocked cage</span>, its finch clinging to the perch despite the open door.',
    emotionalContext: {
      compass: 'Lost Direction — Helpless without a working guide',
      fog: 'Uncertainty — Blinded by an unreadable future',
      cage: 'Fear of Freedom — Hesitating despite an open door',
    },
  },
  {
    index: 1,
    numeral: 'II',
    title: 'The Crossing',
    excerptHtml:
      'Midway across the strait, the <span class="motif-term fog">rising fog</span> curled through the rigging like whispered confessions no one dared speak aloud. Mara tapped the cracked glass of the <span class="motif-term compass">broken compass</span>, wondering whether every old map hid a flaw. Below deck, the <span class="motif-term cage">unlocked cage</span> swayed with the swell, its brass latch clinking an uneasy invitation.',
    emotionalContext: {
      compass: 'Doubt — Questioning inherited paths and old tools',
      fog: 'Hidden Secrets — Sensing truths veiled just out of sight',
      cage: 'Restlessness — Hearing the quiet pull of change',
    },
  },
  {
    index: 2,
    numeral: 'III',
    title: 'The Turning Point',
    excerptHtml:
      'When the lanterns guttered, Mara slipped the <span class="motif-term compass">broken compass</span> into her coat and read the constellations by eye instead. Through a sudden rift in the <span class="motif-term fog">rising fog</span>, the lighthouse keeper’s true signal flashed across the dark water. Beside her boots, the finch hopped onto the sill of the <span class="motif-term cage">unlocked cage</span>, testing the salt wind.',
    emotionalContext: {
      compass: 'Awakening — Setting aside the broken needle to trust her own eyes',
      fog: 'Glimpse of Truth — A sudden rift parting the mystery',
      cage: 'Threshold — Poised at the edge of a brave leap',
    },
  },
  {
    index: 3,
    numeral: 'IV',
    title: 'The Arrival',
    excerptHtml:
      'As the bow touched stone, the <span class="motif-term fog">rising fog</span> lifted in silver ribbons, leaving the harbor luminous and unmistakable. Mara left the <span class="motif-term cage">unlocked cage</span> empty on the quay as the finch spiraled boldly into the bright morning sky. Smiling, she hung the <span class="motif-term compass">broken compass</span> on a post—proof she had found her own north.',
    emotionalContext: {
      compass: 'Self-Reliance — Guided by inner truth, not borrowed brass',
      fog: 'Clarity — Concealed truths revealed in full light',
      cage: 'Liberation — Stepping boldly into hard-won freedom',
    },
  },
];

/**
 * 12 star nodes placed on distinct polar coordinates within each quadrant so
 * the three constellations weave gracefully across the coordinate radar chart
 * with zero icon collisions.
 *
 * Quadrant angles in screen coordinates (y down):
 *   Ch. I   (Top-Left):     PI     to 1.5*PI  (180° to 270°)
 *   Ch. II  (Top-Right):    1.5*PI to 2.0*PI  (270° to 360°)
 *   Ch. III (Bottom-Right): 0      to 0.5*PI  (0° to 90°)
 *   Ch. IV  (Bottom-Left):  0.5*PI to PI      (90° to 180°)
 */
const DEG = Math.PI / 180;

export const STAR_NODES: StarNodeData[] = [
  // Chapter I (Top-Left: 180°..270°)
  { id: 'compass-0', motifId: 'compass', chapterIndex: 0, orbitRadiusFactor: 0.78, orbitAngleRad: 205 * DEG },
  { id: 'fog-0', motifId: 'fog', chapterIndex: 0, orbitRadiusFactor: 0.52, orbitAngleRad: 235 * DEG },
  { id: 'cage-0', motifId: 'cage', chapterIndex: 0, orbitRadiusFactor: 0.80, orbitAngleRad: 254 * DEG },

  // Chapter II (Top-Right: 270°..360°)
  { id: 'compass-1', motifId: 'compass', chapterIndex: 1, orbitRadiusFactor: 0.76, orbitAngleRad: 292 * DEG },
  { id: 'fog-1', motifId: 'fog', chapterIndex: 1, orbitRadiusFactor: 0.50, orbitAngleRad: 325 * DEG },
  { id: 'cage-1', motifId: 'cage', chapterIndex: 1, orbitRadiusFactor: 0.80, orbitAngleRad: 344 * DEG },

  // Chapter III (Bottom-Right: 0°..90°)
  { id: 'compass-2', motifId: 'compass', chapterIndex: 2, orbitRadiusFactor: 0.78, orbitAngleRad: 22 * DEG },
  { id: 'fog-2', motifId: 'fog', chapterIndex: 2, orbitRadiusFactor: 0.52, orbitAngleRad: 52 * DEG },
  { id: 'cage-2', motifId: 'cage', chapterIndex: 2, orbitRadiusFactor: 0.80, orbitAngleRad: 74 * DEG },

  // Chapter IV (Bottom-Left: 90°..180°)
  { id: 'compass-3', motifId: 'compass', chapterIndex: 3, orbitRadiusFactor: 0.78, orbitAngleRad: 112 * DEG },
  { id: 'fog-3', motifId: 'fog', chapterIndex: 3, orbitRadiusFactor: 0.50, orbitAngleRad: 142 * DEG },
  { id: 'cage-3', motifId: 'cage', chapterIndex: 3, orbitRadiusFactor: 0.80, orbitAngleRad: 164 * DEG },
];

export function getStarNodeById(id: string): StarNodeData | undefined {
  return STAR_NODES.find((n) => n.id === id);
}
