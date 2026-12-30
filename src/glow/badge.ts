/*
 * Les pastilles d'etat posees sur un avatar : trois points, une question, un compte, un echec.
 * Ici, sans DOM : leurs couleurs et leurs signes, pour `GlowBadge` et pour un rendu natif.
 * Elles sont peintes comme les personnages : profond en haut, lumineux en bas, un lisere clair
 * a l'interieur du bord et une lueur courte.
 */
import { COLOR_BY_ID } from '../bot/skins.js'
import { CREME, couleurDeLueur, rampeDe, rampeDeTrois, type Rampe } from './couleur.js'

export const GLOW_BADGES = [
  'working',
  'question',
  'approval',
  'takeover',
  'queued',
  'count',
  'failed',
  'done',
  'ready'
] as const
export type GlowBadgeKind = (typeof GLOW_BADGES)[number]

type Trois = readonly [string, string, string]
const AMBRE: Trois = ['#a63206', '#e2660a', '#ffb94a']
const VERT: Trois = ['#0c6b45', '#1f9d5f', '#86f2a2']

/** CHOISI, a l'oeil, contre les looks des personnages : le milieu porte un signe creme lisible */
const COULEURS: Record<GlowBadgeKind, Trois> = {
  // les points n'ont pas de fond : c'est la premiere boule qui repond pour eux
  working: ['#5a2ee0', '#9a6bff', '#dcc0ff'],
  question: AMBRE,
  approval: AMBRE,
  takeover: AMBRE,
  queued: ['#262d4d', '#56638f', '#a8b8ea'],
  count: ['#35178a', '#7440ee', '#c99cff'],
  failed: ['#8a0d33', '#e02a48', '#ff937c'],
  done: VERT,
  ready: ['#12905a', '#2ccb74', '#a6ffb4']
}
/** les trois boules sans couleur demandee : violet, menthe, rose, comme celles de la peluche */
const BOULES: readonly Trois[] = [
  COULEURS.working,
  ['#0b8f86', '#2fd6bd', '#b4ffe4'],
  ['#c02a86', '#ff6bb5', '#ffc9dc']
]

export interface GlowBadgeColors {
  /** 17 couleurs `#rrggbb`, du haut de la pastille vers sa base */
  ramp: Rampe
  /** le lisere clair, a l'interieur du bord */
  rim: string
  glow: string
  /** le signe ou le chiffre */
  ink: string
  /** les trois boules de `working`, chacune avec sa rampe ; vide pour les autres etats */
  dots: readonly Rampe[]
}

/** Les couleurs d'une pastille. `color` : un id du personnaliseur ou `#rrggbb` ; inconnu, il est ignore. */
export function glowBadgeColors(kind: GlowBadgeKind, color = ''): GlowBadgeColors {
  const hex = COLOR_BY_ID.get(color)?.hex ?? (/^#[0-9a-f]{6}$/i.test(color) ? color : null)
  const ramp = hex ? rampeDe(hex) : rampeDeTrois(COULEURS[kind])
  const dots = kind !== 'working' ? [] : BOULES.map(hex ? () => ramp : rampeDeTrois)
  return { ramp, rim: ramp[16]!, glow: couleurDeLueur(ramp), ink: CREME, dots }
}

export interface GlowBadgeGlyph {
  /** dans un carre de 24 ; bouts et angles ronds */
  d: string
  stroke: number
  /** une forme pleine, dont le trait n'arrondit que les angles */
  fill?: true
}

/*
 * Epais et simples : une pastille fait 16 a 20 px, un signe fin y devient une tache. Ils sont
 * centres a l'oeil, pas sur leur boite : lourds du haut, ils y paraissaient trop hauts. Les
 * aiguilles, elles, partent du centre : la pastille est le cadran.
 */
const COCHE: GlowBadgeGlyph = { d: 'M5.8 12.6l4.2 4.2 8.2-9.2', stroke: 3.4 }
const GLYPHES: Partial<Record<GlowBadgeKind, GlowBadgeGlyph>> = {
  question: { d: 'M7.7 8.8a4.2 4.2 0 1 1 6.3 3.9c-1.6.9-2.3 1.6-2.3 3M11.7 20v.01', stroke: 3.4 },
  approval: { d: 'M12 5.1l6 2.2v4.8c0 3.8-2.4 6.2-6 7.8-3.6-1.6-6-4-6-7.8V7.3z', stroke: 1.6, fill: true },
  takeover: { d: 'M6.7 6.5l12 4.6-5.2 2.4-2.4 5.4z', stroke: 2, fill: true },
  queued: { d: 'M12 5.6v6.8l4.6 2.7', stroke: 3.2 },
  failed: { d: 'M7 7l10 10M17 7L7 17', stroke: 3.6 },
  done: COCHE
}
/** Le signe d'une pastille ; aucun pour `working`, `count` et `ready`. */
export const glowBadgeGlyph = (kind: GlowBadgeKind): GlowBadgeGlyph | undefined => GLYPHES[kind]
