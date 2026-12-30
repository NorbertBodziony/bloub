import type { Accessor } from 'solid-js'
import { clamp } from '../bot/math.js'
import { RAYON } from '../bot/repere.js'
import { matrixOf } from '../plush/motion.js'
import type { GlowColors } from './appearance.js'
import type { GlowCharacter } from './catalogue.js'
import type { Scene, Surprise } from './surprises.js'
import type { Trait } from './visage.js'

/*
 * Ce que `GlowBot` date et que `layer.tsx` dessine, sans DOM : le corps porte, le regard qui
 * change a paupieres closes, l'appui d'un clic, les surprises en cours. Tout est une fonction
 * de l'horloge du bot.
 */

/** un personnage dans une couleur ; `corps` est nul tant que son image n'est pas prete */
export interface Habit {
  clef: string
  perso: GlowCharacter
  corps: string | null
  couleurs: GlowColors
}

/** le passage d'un habit a l'autre ; `fondu` : le meme personnage change de couleur */
export interface GlowPassage {
  avant: Habit
  apres: Habit
  debut: number
  fondu: boolean
}

/* --- le regard ------------------------------------------------------------- */

/** le dessin d'un oeil et sa couleur : ils changent paupieres closes, jamais a l'oeil ouvert */
export interface Regard {
  trait: Trait
  couleur: string
}
export interface RegardPiste {
  avant: Regard
  apres: Regard
  at: number
}
/** un clignement de plus, le temps de l'echange */
export const PAUPIERE = 0.2

export const regardFixe = (r: Regard): RegardPiste => ({ avant: r, apres: r, at: -Infinity })
export const regardA = (p: RegardPiste, t: number): Regard => (t - p.at < PAUPIERE / 2 ? p.avant : p.apres)
/** l'ouverture de la paupiere de l'echange : 1 hors echange, jamais tout a fait 0 */
export const paupiereA = (p: RegardPiste, t: number): number => {
  const q = (t - p.at) / PAUPIERE
  return q < 0 || q >= 1 ? 1 : Math.max(0.04, Math.abs(2 * q - 1))
}
/** Vers un autre regard. Pas encore echange, l'oeil se ferme deja : seule l'arrivee change. */
export function versRegard(p: RegardPiste, r: Regard, t: number): RegardPiste {
  if (p.apres.trait === r.trait && p.apres.couleur === r.couleur) return p
  return t - p.at < PAUPIERE / 2 ? { ...p, apres: r } : { avant: p.apres, apres: r, at: t }
}

/* --- l'appui --------------------------------------------------------------- */

const APPUI = 0.07
/** au-dela, l'appui est invisible */
export const APPUI_DUREE = 0.6
/** Un clic enfonce le personnage puis le rend, sans jamais depasser. CHOISI. */
export function appuiA(depuis: number): number {
  if (!(depuis >= 0) || depuis > APPUI_DUREE) return 0
  return depuis < APPUI ? Math.sin((depuis / APPUI) * (Math.PI / 2)) : Math.exp(-(depuis - APPUI) / 0.1)
}

/* --- le balancement ---------------------------------------------------------- */

/*
 * MESURE sur la video de reference (image par image, le nuage de 3,2 a 7 s) : le corps respire
 * a aire constante, plus large quand il est moins haut, et penche d'un cote puis de l'autre sur
 * sa base. Les deux periodes ne tombent pas ensemble : le mouvement ne se repete pas a l'oeil.
 * L'ombre, elle, ne bouge pas. Le decalage entre les deux courbes est CHOISI : nul a t = 0.
 */
export const SOUFFLE = { periode: 4.2, part: 0.0136 }
export const PENCHE = { periode: 7.5, degres: 1.15 }

/** Le corps a l'instant `t` : son angle, et sa largeur et sa hauteur en part du repos. */
export function balanceA(t: number, force = 1): { angle: number; sx: number; sy: number } {
  const k = SOUFFLE.part * force * Math.sin((2 * Math.PI * t) / SOUFFLE.periode)
  return { angle: PENCHE.degres * force * Math.sin((2 * Math.PI * t) / PENCHE.periode), sx: 1 + k, sy: 1 - k }
}

/* --- les surprises --------------------------------------------------------- */

export type ImagesScene = Pick<Scene, 'body' | 'hat' | 'back'>
export interface Acte {
  s: Surprise
  at: number
  /** l'image fixe des mouvements reduits, choisie au clic */
  calme: boolean
  /** les images du personnage, nulles tant qu'elles chargent */
  images: Accessor<ImagesScene | null>
  /** les looks que la surprise traverse, dans l'ordre : l'image du corps et ses couleurs */
  robes: Accessor<readonly { url: string; couleurs: GlowColors }[]>
}

/** Ou en est une surprise : l'instant de son dessin, et son opacite en mouvements reduits. */
export function avance(a: Acte, t: number): { u: number; fondu: number } {
  const reel = t - a.at
  const d = a.s.d
  return a.calme
    ? { u: d * 0.42, fondu: clamp(Math.min(reel / 0.3, (d - reel) / 0.3)) }
    : { u: clamp(reel, 0, d), fondu: 1 }
}

/** L'opacite de chaque robe d'une surprise, posees l'une sur l'autre par-dessus le corps. */
export function poidsDesRobes(a: Acte, t: number, n: number): number[] {
  const poids = Array<number>(n).fill(0)
  if (!a.s.tint || !n) return poids
  const { u, fondu } = avance(a, t)
  const { look, k } = a.s.tint(u, a.s.d)
  if (!a.s.walk) poids[0] = k * fondu
  else {
    // de la robe d'avant a celle de l'etape ; la derniere etape rend la couleur portee
    if (look > 0 && look - 1 < n) poids[look - 1] = fondu * (look < n ? 1 : 1 - k)
    if (look < n) poids[look] = k * fondu
  }
  return poids
}

/** l'air laisse sous les yeux, en part du rayon du visage (CHOISI) */
const MENTON = 0.12

/**
 * De combien remonter les deux yeux pour qu'ils restent sur le corps : `wide` regarde si bas
 * que ceux du champignon, dont le visage est court, sortaient par le menton. Un seul decalage
 * pour les deux, donc une isometrie. L'etendue se lit PAUPIERE OUVERTE : lue sur l'oeil ecrase,
 * chaque clignement ferait descendre le visage. `bas` et le resultat sont dans l'unite des yeux.
 */
export function remontee(yeux: readonly { matrix: string; w: number; h: number; open: number }[], bas: number): number {
  let fond = -Infinity
  for (const { matrix, w, h, open } of yeux) {
    const [, b = 0, , d = 1, , f = 0] = matrixOf(matrix)
    const o = Math.min(1, open) || 1
    fond = Math.max(fond, f + Math.hypot((w / 2) * b, (h / 2) * d) / o)
  }
  return Math.min(0, bas - MENTON * RAYON - fond)
}
